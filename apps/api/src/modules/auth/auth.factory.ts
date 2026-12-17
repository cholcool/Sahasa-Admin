import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { APIError, createAuthMiddleware, getIP, getSessionFromCtx } from 'better-auth/api';
import type { Env } from '#src/config/env.js';
import type { PrismaClient } from '#src/generated/prisma/client.js';
import type { MailService } from '#src/modules/mail/mail.service.js';
import { authEventAfter, writeAuthAudit, type AuthEvent } from './auth-audit.js';
import { NEW_PASSWORD_PATHS, newPasswordError, PASSWORD_MIN_LENGTH } from './password-policy.js';

export interface AuthDeps {
  prisma: PrismaClient;
  mail: Pick<MailService, 'send'>;
  env: Pick<
    Env,
    | 'NODE_ENV'
    | 'BETTER_AUTH_SECRET'
    | 'BETTER_AUTH_URL'
    | 'WEB_ORIGIN'
    | 'SESSION_IDLE_MINUTES'
    | 'TRUSTED_PROXIES'
  >;
}

/** Seconds between session refreshes; the web pings at most this often while the user is active */
export const SESSION_REFRESH_SECONDS = 60;

/**
 * Sliding session: expires `idleMinutes` after the last refresh. Refreshing at most once a
 * minute keeps the server expiry within a minute of the user's last activity, so the web's
 * idle warning (based on the same minutes, see /api/me) shows before the server drops it.
 */
export function sessionTimes(idleMinutes: number) {
  return { expiresIn: idleMinutes * 60, updateAge: SESSION_REFRESH_SECONDS };
}

/** Reject login for users that are deactivated or soft-deleted (SRS 60) */
export async function assertUserCanLogin(prisma: PrismaClient, userId: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: BigInt(userId) },
    select: { isActive: true, deletedAt: true },
  });
  if (!user || !user.isActive || user.deletedAt) {
    throw new APIError('FORBIDDEN', { message: 'บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' });
  }
}

/**
 * Better Auth for email/password login (Notes 5.4).
 * - users are created by an admin (sign-up is disabled), ids are BIGINT auto increment
 * - sessions and rate limit counters live in MariaDB (no in-memory state on Hostinger)
 */
const logger = new Logger('Auth');

export function createAuth({ prisma, mail, env }: AuthDeps) {
  const { expiresIn, updateAge } = sessionTimes(env.SESSION_IDLE_MINUTES);
  const advanced = {
    database: { generateId: 'serial' as const },
    // Client IP for rate limit and audit log (X-Forwarded-For behind the host's proxy)
    ...(env.TRUSTED_PROXIES.length > 0 && { ipAddress: { trustedProxies: env.TRUSTED_PROXIES } }),
  };
  const ipOf = (source: Request | Headers | undefined) =>
    source ? getIP(source, { advanced }) : null;

  // An audit failure must not change the auth response (e.g. turn a 401 into a 500)
  const audit = async (event: AuthEvent, ipAddress: string | null) => {
    try {
      await writeAuthAudit(prisma, event, ipAddress);
    } catch (error) {
      logger.error(`audit ${event.action} failed`, error);
    }
  };

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    basePath: '/api/auth',
    trustedOrigins: [env.WEB_ORIGIN],
    database: prismaAdapter(prisma, { provider: 'mysql' }),
    advanced,

    user: {
      modelName: 'user',
      additionalFields: {
        // Set by our own user service, never by the client
        username: { type: 'string', required: true, input: false },
        roleId: { type: 'number', required: true, input: false },
      },
    },
    session: { modelName: 'authSession', expiresIn, updateAge },
    account: { modelName: 'authAccount' },
    verification: { modelName: 'authVerification' },

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      autoSignIn: false,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      revokeSessionsOnPasswordReset: true,
      // The prototype tells users the link is valid for 30 minutes
      resetPasswordTokenExpiresIn: 30 * 60,
      sendResetPassword: async ({ user, token }) => {
        const link = `${env.WEB_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;
        await mail.send({
          to: user.email,
          subject: 'ตั้งรหัสผ่านใหม่ · ระบบจัดการออเดอร์ สหัสา',
          text: `สวัสดีคุณ ${user.name}\n\nกดลิงก์นี้เพื่อตั้งรหัสผ่านใหม่ (ลิงก์มีอายุ 30 นาที)\n${link}\n\nถ้าคุณไม่ได้ขอตั้งรหัสผ่านใหม่ ไม่ต้องทำอะไร`,
        });
      },
      onPasswordReset: async ({ user }, request) => {
        await audit({ action: 'auth.password_reset', userId: user.id }, ipOf(request));
      },
    },

    rateLimit: {
      enabled: env.NODE_ENV === 'production',
      storage: 'database',
      modelName: 'rateLimit',
      window: 60,
      max: 100,
      customRules: {
        '/sign-in/email': { window: 60, max: 5 },
        '/request-password-reset': { window: 300, max: 3 },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === '/sign-out') {
          // Log before Better Auth deletes the session, afterwards the user is unknown
          const current = await getSessionFromCtx(ctx);
          if (current) {
            await audit(
              { action: 'auth.logout', userId: current.user.id },
              ipOf(ctx.request ?? ctx.headers),
            );
          }
          return;
        }
        if (!NEW_PASSWORD_PATHS.includes(ctx.path)) return;
        const message = newPasswordError(ctx.body);
        if (message) throw new APIError('BAD_REQUEST', { message });
      }),
      after: createAuthMiddleware(async (ctx) => {
        const event = authEventAfter({
          path: ctx.path,
          body: ctx.body,
          returned: ctx.context.returned,
          sessionUserId: ctx.context.session?.user.id,
        });
        if (event) await audit(event, ipOf(ctx.request ?? ctx.headers));
      }),
    },

    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            await assertUserCanLogin(prisma, session.userId);
          },
          after: async (session, ctx) => {
            // Changing the password (with revokeOtherSessions) issues a new session for the
            // same browser; it is logged as auth.password_changed, not as a new login
            if (ctx?.path === '/change-password') return;
            const userId = BigInt(session.userId);
            await prisma.$transaction([
              prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } }),
              prisma.auditLog.create({
                data: {
                  userId,
                  action: 'auth.login',
                  ipAddress: session.ipAddress || null,
                  createdBy: userId,
                },
              }),
            ]);
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
