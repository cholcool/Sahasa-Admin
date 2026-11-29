import { isAPIError } from 'better-auth/api';
import type { PrismaClient } from '#src/generated/prisma/client.js';

/** Audit actions written by the auth module (`audit_logs.action`) */
export type AuthAuditAction =
  | 'auth.login'
  | 'auth.login_failed'
  | 'auth.logout'
  | 'auth.password_reset_requested'
  | 'auth.password_reset'
  | 'auth.password_changed';

export interface AuthEvent {
  action: AuthAuditAction;
  /** Better Auth user id (string of the BIGINT id) when known */
  userId?: string | undefined;
  /** Email the request was made for; used to find the user when `userId` is unknown */
  email?: string | undefined;
  /** Error code of a failed request */
  reason?: string | undefined;
}

export function readEmail(body: unknown): string | undefined {
  if (typeof body !== 'object' || body === null || !('email' in body)) return undefined;
  return typeof body.email === 'string' ? body.email.trim().toLowerCase() : undefined;
}

function errorReason(error: unknown): string | undefined {
  if (!isAPIError(error)) return undefined;
  const body: unknown = error.body;
  const code =
    typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string'
      ? body.code
      : undefined;
  return code ?? String(error.status);
}

/**
 * Maps a finished Better Auth request to the audit event it should leave.
 * Successful login is logged by the session hook, logout before the session
 * is deleted and a completed reset by `onPasswordReset`, so they are not here.
 */
export function authEventAfter(input: {
  path: string;
  body: unknown;
  returned: unknown;
  sessionUserId?: string | undefined;
}): AuthEvent | null {
  const failed = isAPIError(input.returned);
  switch (input.path) {
    case '/sign-in/email':
      return failed
        ? {
            action: 'auth.login_failed',
            email: readEmail(input.body),
            reason: errorReason(input.returned),
          }
        : null;
    case '/request-password-reset':
      // The response is the same whether or not the email exists, the log tells them apart
      return failed
        ? null
        : { action: 'auth.password_reset_requested', email: readEmail(input.body) };
    case '/change-password':
      return !failed && input.sessionUserId
        ? { action: 'auth.password_changed', userId: input.sessionUserId }
        : null;
    default:
      return null;
  }
}

export async function writeAuthAudit(
  prisma: PrismaClient,
  event: AuthEvent,
  ipAddress: string | null,
): Promise<void> {
  let userId = event.userId ? BigInt(event.userId) : null;
  if (userId === null && event.email) {
    const user = await prisma.user.findUnique({
      where: { email: event.email },
      select: { id: true },
    });
    userId = user?.id ?? null;
  }
  const details = {
    ...(event.email && { email: event.email }),
    ...(event.reason && { reason: event.reason }),
  };
  await prisma.auditLog.create({
    data: {
      userId,
      action: event.action,
      ipAddress,
      afterData: Object.keys(details).length > 0 ? details : undefined,
      createdBy: userId,
    },
  });
}
