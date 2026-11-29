import { verifyPassword } from 'better-auth/crypto';
import type { PrismaService } from '#src/prisma/prisma.service.js';
import { UsersService } from './users.service.js';

interface AccountArgs {
  data: { providerId: string; accountId: string; password: string };
}

type Row = { id: bigint } | null;

function setup(opts: { role?: Row; taken?: Row } = {}) {
  const role = opts.role === undefined ? { id: 1n } : opts.role;
  const taken = opts.taken ?? null;
  const tx = {
    user: {
      create: vi.fn<(args: unknown) => Promise<{ id: bigint }>>().mockResolvedValue({ id: 7n }),
    },
    authAccount: { create: vi.fn<(args: AccountArgs) => Promise<object>>().mockResolvedValue({}) },
  };
  const prisma = {
    role: { findFirst: vi.fn<() => Promise<Row>>().mockResolvedValue(role) },
    user: { findFirst: vi.fn<() => Promise<Row>>().mockResolvedValue(taken) },
    $transaction: vi.fn<(fn: (t: typeof tx) => unknown) => unknown>((fn) => fn(tx)),
  };
  return { service: new UsersService(prisma as unknown as PrismaService), prisma, tx };
}

const input = {
  email: '  Admin@Sahasa.co.th ',
  username: 'admin',
  name: 'ผู้ดูแล',
  roleCode: 'admin',
  password: 'Abcdefg1',
};

describe('UsersService.createWithPassword', () => {
  it('สร้างผู้ใช้และบัญชี credential ที่ hash รหัสผ่านแล้ว', async () => {
    const { service, tx } = setup();
    await service.createWithPassword(input);

    expect(tx.user.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ email: 'admin@sahasa.co.th', username: 'admin', roleId: 1n }),
    });
    const account = tx.authAccount.create.mock.calls[0]?.[0];
    expect(account?.data.providerId).toBe('credential');
    expect(account?.data.accountId).toBe('7');
    expect(account?.data.password).not.toBe(input.password);
    await expect(
      verifyPassword({ hash: account?.data.password ?? '', password: input.password }),
    ).resolves.toBe(true);
  });

  it('ไม่สร้างเมื่อรหัสผ่านไม่ผ่านเงื่อนไข', async () => {
    const { service, prisma } = setup();
    await expect(service.createWithPassword({ ...input, password: 'short' })).rejects.toThrow(
      'รหัสผ่านต้อง',
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('ไม่สร้างเมื่อไม่พบ Role', async () => {
    const { service } = setup({ role: null });
    await expect(service.createWithPassword(input)).rejects.toThrow('ไม่พบ Role');
  });

  it('ไม่สร้างเมื่ออีเมลหรือชื่อผู้ใช้ซ้ำ', async () => {
    const { service } = setup({ taken: { id: 1n } });
    await expect(service.createWithPassword(input)).rejects.toThrow('มีอยู่แล้ว');
  });
});

describe('UsersService.setActive', () => {
  interface AuditArgs {
    data: { action: string; entityId: string; afterData: object };
  }

  function setupActive(current: { id: bigint; isActive: boolean } | null) {
    const tx = {
      user: { update: vi.fn<(args: unknown) => Promise<object>>().mockResolvedValue({ id: 7n }) },
      authSession: {
        deleteMany: vi.fn<(args: unknown) => Promise<{ count: number }>>().mockResolvedValue({
          count: 2,
        }),
      },
      auditLog: { create: vi.fn<(args: AuditArgs) => Promise<object>>().mockResolvedValue({}) },
    };
    const prisma = {
      user: { findFirst: vi.fn<() => Promise<typeof current>>().mockResolvedValue(current) },
      $transaction: vi.fn<(fn: (t: typeof tx) => unknown) => unknown>((fn) => fn(tx)),
    };
    return { service: new UsersService(prisma as unknown as PrismaService), prisma, tx };
  }

  it('ปิดใช้งานแล้วลบ session ทั้งหมดของผู้ใช้ และบันทึก audit log', async () => {
    const { service, tx } = setupActive({ id: 7n, isActive: true });
    const result = await service.setActive(7n, false, 1n);

    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: 7n },
      data: { isActive: false, updatedBy: 1n },
    });
    expect(tx.authSession.deleteMany).toHaveBeenCalledWith({ where: { userId: 7n } });
    expect(result.revokedSessions).toBe(2);
    expect(tx.auditLog.create.mock.calls[0]?.[0].data).toMatchObject({
      action: 'user.deactivated',
      entityId: '7',
      afterData: { isActive: false, revokedSessions: 2 },
    });
  });

  it('เปิดใช้งานไม่ลบ session', async () => {
    const { service, tx } = setupActive({ id: 7n, isActive: false });
    await service.setActive(7n, true, 1n);
    expect(tx.authSession.deleteMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create.mock.calls[0]?.[0].data.action).toBe('user.activated');
  });

  it('สถานะเดิมอยู่แล้ว ไม่บันทึก audit log ซ้ำ', async () => {
    const { service, tx } = setupActive({ id: 7n, isActive: false });
    await service.setActive(7n, false, 1n);
    expect(tx.authSession.deleteMany).toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it('ปิดใช้งานบัญชีตัวเองไม่ได้', async () => {
    const { service, prisma } = setupActive({ id: 1n, isActive: true });
    await expect(service.setActive(1n, false, 1n)).rejects.toThrow('ตัวเองไม่ได้');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('ไม่พบผู้ใช้ (หรือถูกลบไปแล้ว)', async () => {
    const { service } = setupActive(null);
    await expect(service.setActive(9n, false, 1n)).rejects.toThrow('ไม่พบผู้ใช้');
  });
});
