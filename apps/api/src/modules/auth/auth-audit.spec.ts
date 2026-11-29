import { APIError } from 'better-auth/api';
import type { PrismaClient } from '#src/generated/prisma/client.js';
import { authEventAfter, readEmail, writeAuthAudit } from './auth-audit.js';

const wrongPassword = new APIError('UNAUTHORIZED', {
  code: 'INVALID_EMAIL_OR_PASSWORD',
  message: 'Invalid email or password',
});

describe('readEmail', () => {
  it('ตัดช่องว่างและแปลงเป็นตัวพิมพ์เล็ก', () => {
    expect(readEmail({ email: ' Sales@Sahasa.co.th ' })).toBe('sales@sahasa.co.th');
  });

  it('ไม่มีอีเมลใน body คืน undefined', () => {
    expect(readEmail(undefined)).toBeUndefined();
    expect(readEmail({ email: 1 })).toBeUndefined();
  });
});

describe('authEventAfter', () => {
  it('login ไม่สำเร็จ บันทึกอีเมลและรหัสข้อผิดพลาด ไม่บันทึกรหัสผ่าน', () => {
    const event = authEventAfter({
      path: '/sign-in/email',
      body: { email: 'a@b.test', password: 'secret' },
      returned: wrongPassword,
    });
    expect(event).toEqual({
      action: 'auth.login_failed',
      email: 'a@b.test',
      reason: 'INVALID_EMAIL_OR_PASSWORD',
    });
    expect(JSON.stringify(event)).not.toContain('secret');
  });

  it('login ไม่ผ่านเพราะบัญชีถูกปิด ใช้ status เป็นเหตุผลเมื่อไม่มี code', () => {
    const event = authEventAfter({
      path: '/sign-in/email',
      body: { email: 'a@b.test' },
      returned: new APIError('FORBIDDEN', { message: 'ปิดใช้งาน' }),
    });
    expect(event?.reason).toBe('FORBIDDEN');
  });

  it('login สำเร็จไม่บันทึกที่นี่ (บันทึกตอนสร้าง session)', () => {
    expect(
      authEventAfter({ path: '/sign-in/email', body: {}, returned: { token: 'x' } }),
    ).toBeNull();
  });

  it('ขอ reset รหัสผ่าน บันทึกอีเมลที่ขอ', () => {
    expect(
      authEventAfter({
        path: '/request-password-reset',
        body: { email: 'a@b.test' },
        returned: { status: true },
      }),
    ).toEqual({ action: 'auth.password_reset_requested', email: 'a@b.test' });
  });

  it('เปลี่ยนรหัสผ่านสำเร็จ บันทึกผู้ใช้ที่ login อยู่', () => {
    expect(
      authEventAfter({
        path: '/change-password',
        body: {},
        returned: { token: null },
        sessionUserId: '5',
      }),
    ).toEqual({ action: 'auth.password_changed', userId: '5' });
    expect(
      authEventAfter({
        path: '/change-password',
        body: {},
        returned: wrongPassword,
        sessionUserId: '5',
      }),
    ).toBeNull();
  });

  it('path อื่นไม่บันทึก', () => {
    expect(authEventAfter({ path: '/get-session', body: {}, returned: {} })).toBeNull();
  });
});

describe('writeAuthAudit', () => {
  function prismaWith(found: { id: bigint } | null) {
    const findUnique = vi
      .fn<(args: unknown) => Promise<{ id: bigint } | null>>()
      .mockResolvedValue(found);
    const create = vi.fn<(args: { data: Record<string, unknown> }) => Promise<object>>();
    create.mockResolvedValue({});
    const prisma = { user: { findUnique }, auditLog: { create } } as unknown as PrismaClient;
    return { prisma, findUnique, create };
  }

  it('หา user จากอีเมลเมื่อไม่รู้ id', async () => {
    const { prisma, create } = prismaWith({ id: 9n });
    await writeAuthAudit(
      prisma,
      { action: 'auth.login_failed', email: 'a@b.test', reason: 'X' },
      '1.2.3.4',
    );
    expect(create).toHaveBeenCalledWith({
      data: {
        userId: 9n,
        action: 'auth.login_failed',
        ipAddress: '1.2.3.4',
        afterData: { email: 'a@b.test', reason: 'X' },
        createdBy: 9n,
      },
    });
  });

  it('อีเมลที่ไม่มีในระบบ บันทึกโดยไม่มี user', async () => {
    const { prisma, create } = prismaWith(null);
    await writeAuthAudit(prisma, { action: 'auth.login_failed', email: 'x@b.test' }, null);
    expect(create.mock.calls[0]?.[0].data).toMatchObject({ userId: null, createdBy: null });
  });

  it('รู้ id แล้วไม่ต้องค้นหา และไม่ใส่ afterData ว่าง', async () => {
    const { prisma, findUnique, create } = prismaWith(null);
    await writeAuthAudit(prisma, { action: 'auth.logout', userId: '3' }, null);
    expect(findUnique).not.toHaveBeenCalled();
    expect(create.mock.calls[0]?.[0].data).toMatchObject({ userId: 3n, afterData: undefined });
  });
});
