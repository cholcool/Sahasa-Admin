import { NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '#src/config/env.js';
import type { PrismaService } from '#src/prisma/prisma.service.js';
import { MeService } from './me.service.js';

const perm = (code: string, canView: boolean, extra: Record<string, boolean> = {}) => ({
  canView,
  canCreate: false,
  canEdit: false,
  canConfirm: false,
  canCancel: false,
  canAddAfterCutoff: false,
  ...extra,
  menu: { code, path: `/${code}` },
});

const config = { get: () => 30 } as unknown as ConfigService<Env, true>;

const serviceWith = (user: unknown) =>
  new MeService(
    {
      user: { findUnique: vi.fn<() => Promise<unknown>>().mockResolvedValue(user) },
    } as unknown as PrismaService,
    config,
  );

describe('MeService', () => {
  it('คืนข้อมูลผู้ใช้ Role และเฉพาะเมนูที่มีสิทธิ์ดู', async () => {
    const me = await serviceWith({
      id: 7n,
      email: 'sales01@sahasa.co.th',
      username: 'sales01',
      name: 'เซลส์',
      role: {
        code: 'sales',
        name: 'Sales',
        permissions: [
          perm('orders', true, { canCreate: true, canConfirm: true }),
          perm('accounting', false),
        ],
      },
    }).get('7');

    expect(me.user).toEqual({
      id: '7',
      email: 'sales01@sahasa.co.th',
      username: 'sales01',
      name: 'เซลส์',
    });
    expect(me.role).toEqual({ code: 'sales', name: 'Sales' });
    expect(me.session).toEqual({ idleMinutes: 30 });
    expect(me.permissions).toEqual([
      {
        menu: 'orders',
        path: '/orders',
        view: true,
        create: true,
        edit: false,
        confirm: true,
        cancel: false,
        addAfterCutoff: false,
      },
    ]);
  });

  it('ไม่พบผู้ใช้คืน 404', async () => {
    await expect(serviceWith(null).get('99')).rejects.toBeInstanceOf(NotFoundException);
  });
});
