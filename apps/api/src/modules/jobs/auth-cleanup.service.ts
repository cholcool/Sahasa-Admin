import { Injectable } from '@nestjs/common';
import type { Prisma } from '#src/generated/prisma/client.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

/** Rate limit rows older than this are no longer needed by any rule window */
export const RATE_LIMIT_KEEP_MS = 24 * 60 * 60 * 1000;

/**
 * Expired sessions, and sessions of users who can no longer log in. The second
 * part is a safety net for users turned off outside UsersService.setActive
 * (e.g. directly in phpMyAdmin), which deletes their sessions right away.
 */
export function sessionsToRemove(now: Date) {
  return {
    OR: [
      { expiresAt: { lt: now } },
      { user: { OR: [{ isActive: false }, { deletedAt: { not: null } }] } },
    ],
  } satisfies Prisma.AuthSessionWhereInput;
}

/** Removes expired Better Auth rows so the tables do not grow forever */
@Injectable()
export class AuthCleanupService {
  constructor(private readonly prisma: PrismaService) {}

  async run(now = new Date()) {
    const [sessions, verifications, rateLimits] = await this.prisma.$transaction([
      this.prisma.authSession.deleteMany({ where: sessionsToRemove(now) }),
      this.prisma.authVerification.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.prisma.rateLimit.deleteMany({
        where: { lastRequest: { lt: BigInt(now.getTime() - RATE_LIMIT_KEEP_MS) } },
      }),
    ]);
    return {
      sessions: sessions.count,
      verifications: verifications.count,
      rateLimits: rateLimits.count,
    };
  }
}
