import type { PrismaService } from '#src/prisma/prisma.service.js';
import { RolesService } from './roles.service.js';

const flags = {
  canView: true,
  canCreate: false,
  canEdit: false,
  canConfirm: false,
  canCancel: false,
  canAddAfterCutoff: false,
};

function setup() {
  const prisma = {
    role: {
      findMany: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([
        {
          code: 'sales',
          name: 'Sales',
          description: null,
          permissions: [
            { ...flags, menu: { code: 'orders' } },
            { ...flags, menu: { code: 'old_menu' } },
          ],
          _count: { users: 3 },
        },
      ]),
      findFirst: vi.fn<() => Promise<unknown>>().mockResolvedValue({ id: 2n, code: 'sales' }),
    },
    menu: {
      findMany: vi.fn<() => Promise<unknown[]>>().mockResolvedValue([{ id: 2n, code: 'orders' }]),
    },
    rolePermission: { upsert: vi.fn<(args: unknown) => unknown>().mockReturnValue('upsert') },
    auditLog: { create: vi.fn<(args: unknown) => unknown>().mockReturnValue('audit') },
    $transaction: vi.fn<(ops: unknown[]) => Promise<unknown[]>>().mockResolvedValue([]),
  };
  return { service: new RolesService(prisma as unknown as PrismaService), prisma };
}

describe('RolesService', () => {
  it('คืนทุกเมนูตามลำดับ เมนูที่ไม่มีแถวสิทธิ์ถือว่าปิดทั้งหมด', async () => {
    const [sales] = await setup().service.list();
    expect(sales).toMatchObject({ code: 'sales', locked: false, userCount: 3 });
    expect(sales?.permissions[0]).toMatchObject({ menu: 'dashboard', view: false });
    expect(sales?.permissions.find((p) => p.menu === 'orders')?.view).toBe(true);
    expect(sales?.permissions.some((p) => (p.menu as string) === 'old_menu')).toBe(false);
  });

  it('แก้สิทธิ์ของ Admin ไม่ได้', async () => {
    await expect(setup().service.updatePermissions('admin', [], 1n)).rejects.toThrow('Admin');
  });

  it('บันทึกสิทธิ์ทีละเมนูและบันทึก audit log ใน transaction เดียว', async () => {
    const { service, prisma } = setup();
    const p = {
      menu: 'orders' as const,
      view: true,
      create: true,
      edit: false,
      confirm: false,
      cancel: false,
      addAfterCutoff: false,
    };
    await service.updatePermissions('sales', [p], 1n);
    expect(prisma.rolePermission.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { roleId_menuId: { roleId: 2n, menuId: 2n } },
        update: expect.objectContaining({
          canView: true,
          canCreate: true,
          canEdit: false,
          updatedBy: 1n,
        }),
      }),
    );
    expect(prisma.$transaction).toHaveBeenCalledWith(['upsert', 'audit']);
  });
});
