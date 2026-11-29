import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { PrismaClient } from '#src/generated/prisma/client.js';
import type { PrismaService } from '#src/prisma/prisma.service.js';
import { PermissionGuard } from './permission.guard.js';
import { hasPermission, MENU_CODES, type RequiredPermission } from './permissions.js';

type Row = { id: bigint } | null;

function prismaWith(row: Row) {
  const findFirst = vi.fn<(args: unknown) => Promise<Row>>().mockResolvedValue(row);
  return { prisma: { rolePermission: { findFirst } }, findFirst };
}

describe('MENU_CODES', () => {
  it('ตรงกับเมนูใน prisma/seed.sql', () => {
    const seed = readFileSync(join(import.meta.dirname, '../../../prisma/seed.sql'), 'utf8');
    const block = /INSERT IGNORE INTO menus[^;]+;/.exec(seed)?.[0] ?? '';
    const codes = [...block.matchAll(/\(\s*\d+,\s*'([a-z_]+)'/g)].map((m) => m[1]);
    expect(codes).toEqual([...MENU_CODES]);
  });
});

describe('hasPermission', () => {
  it('ค้นตาม user, เมนู และคอลัมน์ของ action และไม่นับ Role ที่ถูกลบ', async () => {
    const { prisma, findFirst } = prismaWith({ id: 1n });
    await expect(
      hasPermission(prisma as unknown as PrismaClient, 5n, { menu: 'orders', action: 'confirm' }),
    ).resolves.toBe(true);
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        menu: { code: 'orders' },
        role: { deletedAt: null, users: { some: { id: 5n } } },
        canConfirm: true,
      },
      select: { id: true },
    });
  });

  it('ไม่มีแถวสิทธิ์ = ไม่มีสิทธิ์', async () => {
    const { prisma } = prismaWith(null);
    await expect(
      hasPermission(prisma as unknown as PrismaClient, 5n, { menu: 'users', action: 'view' }),
    ).resolves.toBe(false);
  });
});

describe('PermissionGuard', () => {
  function run(opts: { required?: RequiredPermission; userId?: string; row?: Row }) {
    const reflector = new Reflector();
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(opts.required);
    const { prisma, findFirst } = prismaWith(opts.row ?? null);
    const guard = new PermissionGuard(reflector, prisma as unknown as PrismaService);
    const request = { session: opts.userId ? { user: { id: opts.userId } } : null };
    const context = {
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { result: guard.canActivate(context), findFirst };
  }

  const required: RequiredPermission = { menu: 'orders', action: 'view' };

  it('route ที่ไม่ได้กำหนดสิทธิ์ ผ่านโดยไม่ค้น DB', async () => {
    const { result, findFirst } = run({});
    await expect(result).resolves.toBe(true);
    expect(findFirst).not.toHaveBeenCalled();
  });

  it('มีสิทธิ์ ผ่าน', async () => {
    await expect(run({ required, userId: '5', row: { id: 1n } }).result).resolves.toBe(true);
  });

  it('ไม่มีสิทธิ์ ได้ 403', async () => {
    await expect(run({ required, userId: '5', row: null }).result).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('ไม่มี session ได้ 401', async () => {
    await expect(run({ required }).result).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
