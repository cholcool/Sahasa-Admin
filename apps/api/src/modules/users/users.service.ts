import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hashPassword } from 'better-auth/crypto';
import { passwordProblems } from '#src/modules/auth/password-policy.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

export interface CreateUserInput {
  email: string;
  username: string;
  name: string;
  roleCode: string;
  password: string;
  createdBy?: bigint;
}

/**
 * Users are created by an admin, not by public sign-up (SRS 60, Notes 5.4).
 * Writes the user and its Better Auth credential account in one transaction.
 */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async createWithPassword(input: CreateUserInput) {
    const problems = passwordProblems(input.password);
    if (problems.length > 0) throw new BadRequestException(`รหัสผ่านต้อง${problems.join(', ')}`);

    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();
    const role = await this.prisma.role.findFirst({
      where: { code: input.roleCode, deletedAt: null },
    });
    if (!role) throw new BadRequestException(`ไม่พบ Role "${input.roleCode}"`);

    const taken = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { id: true },
    });
    if (taken) throw new ConflictException('อีเมลหรือชื่อผู้ใช้นี้มีอยู่แล้ว');

    const password = await hashPassword(input.password);
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          username,
          name: input.name.trim(),
          roleId: role.id,
          createdBy: input.createdBy,
        },
      });
      await tx.authAccount.create({
        data: {
          userId: user.id,
          providerId: 'credential',
          accountId: String(user.id),
          password,
          createdBy: input.createdBy,
        },
      });
      return user;
    });
  }

  /**
   * Turns a user's login on or off. Deactivating also deletes every session of
   * that user in the same transaction, so a user who is logged in is signed out
   * on the next request instead of when the session expires.
   */
  async setActive(userId: bigint, isActive: boolean, by: bigint) {
    if (!isActive && userId === by) {
      throw new BadRequestException('ปิดการใช้งานบัญชีของตัวเองไม่ได้');
    }
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      select: { id: true, isActive: true },
    });
    if (!user) throw new NotFoundException('ไม่พบผู้ใช้');

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { isActive, updatedBy: by },
      });
      const revoked = isActive ? 0 : (await tx.authSession.deleteMany({ where: { userId } })).count;
      if (user.isActive !== isActive) {
        await tx.auditLog.create({
          data: {
            userId: by,
            action: isActive ? 'user.activated' : 'user.deactivated',
            entityType: 'user',
            entityId: String(userId),
            beforeData: { isActive: user.isActive },
            afterData: { isActive, revokedSessions: revoked },
            createdBy: by,
          },
        });
      }
      return { user: updated, revokedSessions: revoked };
    });
  }
}
