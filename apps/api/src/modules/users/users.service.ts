import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Paged, UserListQuery, UserRow } from '@sahasa/shared';
import { hashPassword } from 'better-auth/crypto';
import { randomBytes } from 'node:crypto';
import type { Prisma } from '#src/generated/prisma/client.js';
import { passwordProblems } from '#src/modules/auth/password-policy.js';
import { PrismaService } from '#src/prisma/prisma.service.js';

export interface CreateUserInput {
  email: string;
  username: string;
  name: string;
  roleCode: string;
  /** Without a password the user gets a random one and must set their own from the invite link */
  password?: string | undefined;
  createdBy?: bigint;
}

export interface UpdateUserInput {
  email?: string | undefined;
  username?: string | undefined;
  name?: string | undefined;
  roleCode?: string | undefined;
  isActive?: boolean | undefined;
}

const USER_ROW = {
  id: true,
  email: true,
  username: true,
  name: true,
  isActive: true,
  lastLoginAt: true,
  role: { select: { code: true, name: true } },
} satisfies Prisma.UserSelect;

type UserRecord = Prisma.UserGetPayload<{ select: typeof USER_ROW }>;

function toRow(u: UserRecord): UserRow {
  return {
    id: String(u.id),
    email: u.email,
    username: u.username,
    name: u.name,
    role: u.role,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  };
}

/**
 * Users are created by an admin, not by public sign-up (SRS 60, Notes 5.4).
 * Writes the user and its Better Auth credential account in one transaction.
 */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async exists(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true },
    });
    return user !== null;
  }

  async list(query: UserListQuery): Promise<Paged<UserRow>> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.role && { role: { code: query.role } }),
      ...(query.q && {
        OR: [
          { name: { contains: query.q } },
          { email: { contains: query.q } },
          { username: { contains: query.q } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: USER_ROW,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items: items.map(toRow), total, page: query.page, pageSize: query.pageSize };
  }

  async get(id: bigint): Promise<UserRow> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: USER_ROW,
    });
    if (!user) throw new NotFoundException('ไม่พบผู้ใช้');
    return toRow(user);
  }

  private async roleId(code: string): Promise<bigint> {
    const role = await this.prisma.role.findFirst({ where: { code, deletedAt: null } });
    if (!role) throw new BadRequestException(`ไม่พบ Role "${code}"`);
    return role.id;
  }

  private async assertUnique(email: string, username: string, exceptId?: bigint) {
    const taken = await this.prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
        ...(exceptId !== undefined && { NOT: { id: exceptId } }),
      },
      select: { id: true },
    });
    if (taken) throw new ConflictException('อีเมลหรือชื่อผู้ใช้นี้มีอยู่แล้ว');
  }

  async createWithPassword(input: CreateUserInput) {
    if (input.password !== undefined) {
      const problems = passwordProblems(input.password);
      if (problems.length > 0) throw new BadRequestException(`รหัสผ่านต้อง${problems.join(', ')}`);
    }

    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();
    const roleId = await this.roleId(input.roleCode);
    await this.assertUnique(email, username);

    // Invited users cannot log in until they set their own password from the email link
    const password = await hashPassword(input.password ?? randomBytes(32).toString('base64url'));
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, username, name: input.name.trim(), roleId, createdBy: input.createdBy },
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
      if (input.createdBy !== undefined) {
        await tx.auditLog.create({
          data: {
            userId: input.createdBy,
            action: 'user.created',
            entityType: 'user',
            entityId: String(user.id),
            afterData: { email, username, name: user.name, role: input.roleCode },
            createdBy: input.createdBy,
          },
        });
      }
      return user;
    });
  }

  /**
   * Edits a user. An admin cannot change their own role or turn themselves off,
   * so the system is never left without anyone who can manage users.
   */
  async update(id: bigint, input: UpdateUserInput, by: bigint): Promise<UserRow> {
    const current = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: { ...USER_ROW, roleId: true },
    });
    if (!current) throw new NotFoundException('ไม่พบผู้ใช้');

    const roleChanged = input.roleCode !== undefined && input.roleCode !== current.role.code;
    if (id === by && roleChanged) throw new BadRequestException('เปลี่ยน Role ของตัวเองไม่ได้');
    const roleId = roleChanged ? await this.roleId(input.roleCode!) : current.roleId;

    const email = input.email?.trim().toLowerCase() ?? current.email;
    const username = input.username?.trim() ?? current.username;
    if (email !== current.email || username !== current.username) {
      await this.assertUnique(email, username, id);
    }
    const name = input.name?.trim() ?? current.name;

    const changed =
      email !== current.email ||
      username !== current.username ||
      name !== current.name ||
      roleChanged;
    if (changed) {
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: { id },
          data: { email, username, name, roleId, updatedBy: by },
        }),
        this.prisma.auditLog.create({
          data: {
            userId: by,
            action: 'user.updated',
            entityType: 'user',
            entityId: String(id),
            beforeData: {
              email: current.email,
              username: current.username,
              name: current.name,
              role: current.role.code,
            },
            afterData: { email, username, name, role: input.roleCode ?? current.role.code },
            createdBy: by,
          },
        }),
      ]);
    }
    if (input.isActive !== undefined && input.isActive !== current.isActive) {
      await this.setActive(id, input.isActive, by);
    }
    return this.get(id);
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
