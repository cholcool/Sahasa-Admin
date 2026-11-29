import type { PrismaService } from '#src/prisma/prisma.service.js';
import {
  AuthCleanupService,
  RATE_LIMIT_KEEP_MS,
  sessionsToRemove,
} from './auth-cleanup.service.js';

const deleted = (count: number) =>
  vi.fn<(args: unknown) => { count: number }>().mockReturnValue({ count });

describe('AuthCleanupService', () => {
  it('ลบ session ที่หมดอายุหรือของผู้ใช้ที่ปิดใช้งาน token ที่หมดอายุ และตัวนับ rate limit ที่เก่ากว่า 1 วัน', async () => {
    const prisma = {
      authSession: { deleteMany: deleted(2) },
      authVerification: { deleteMany: deleted(1) },
      rateLimit: { deleteMany: deleted(5) },
      $transaction: vi.fn<(ops: unknown[]) => Promise<unknown[]>>((ops) => Promise.all(ops)),
    };
    const now = new Date('2026-11-29T00:00:00.000Z');

    const result = await new AuthCleanupService(prisma as unknown as PrismaService).run(now);

    expect(result).toEqual({ sessions: 2, verifications: 1, rateLimits: 5 });
    expect(prisma.authSession.deleteMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { expiresAt: { lt: now } },
          { user: { OR: [{ isActive: false }, { deletedAt: { not: null } }] } },
        ],
      },
    });
    expect(sessionsToRemove(now).OR[0]).toEqual({ expiresAt: { lt: now } });
    expect(prisma.rateLimit.deleteMany).toHaveBeenCalledWith({
      where: { lastRequest: { lt: BigInt(now.getTime() - RATE_LIMIT_KEEP_MS) } },
    });
  });
});
