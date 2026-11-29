import type { PrismaClient } from '#src/generated/prisma/client.js';
import { assertUserCanLogin, sessionTimes } from './auth.factory.js';
import { NEW_PASSWORD_PATHS, newPasswordError, passwordProblems } from './password-policy.js';

type LoginRow = { isActive: boolean; deletedAt: Date | null } | null;

function prismaWith(user: LoginRow) {
  const findUnique = vi.fn<(args: unknown) => Promise<LoginRow>>().mockResolvedValue(user);
  const prisma = { user: { findUnique } } as unknown as PrismaClient;
  return { prisma, findUnique };
}

describe('sessionTimes', () => {
  it('หมดอายุตามนาทีที่ไม่ได้ใช้งาน และต่ออายุทุก 1/6 ของเวลานั้น', () => {
    expect(sessionTimes(30)).toEqual({ expiresIn: 1800, updateAge: 300 });
  });

  it('ต่ออายุไม่ถี่กว่าทุก 60 วินาที', () => {
    expect(sessionTimes(5).updateAge).toBe(60);
  });
});

describe('assertUserCanLogin', () => {
  it('ผู้ใช้ที่เปิดใช้งานอยู่ login ได้', async () => {
    const { prisma } = prismaWith({ isActive: true, deletedAt: null });
    await expect(assertUserCanLogin(prisma, '1')).resolves.toBeUndefined();
  });

  it('ผู้ใช้ที่ถูกปิดการใช้งาน login ไม่ได้', async () => {
    const { prisma } = prismaWith({ isActive: false, deletedAt: null });
    await expect(assertUserCanLogin(prisma, '1')).rejects.toThrow('ถูกปิดการใช้งาน');
  });

  it('ผู้ใช้ที่ถูกลบ (soft delete) login ไม่ได้', async () => {
    const { prisma } = prismaWith({ isActive: true, deletedAt: new Date() });
    await expect(assertUserCanLogin(prisma, '1')).rejects.toThrow('ถูกปิดการใช้งาน');
  });

  it('ไม่พบผู้ใช้ login ไม่ได้', async () => {
    const { prisma } = prismaWith(null);
    await expect(assertUserCanLogin(prisma, '1')).rejects.toThrow('ถูกปิดการใช้งาน');
  });

  it('ค้นผู้ใช้ด้วย id แบบ BigInt', async () => {
    const { prisma, findUnique } = prismaWith({ isActive: true, deletedAt: null });
    await assertUserCanLogin(prisma, '42');
    expect(findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 42n } }));
  });
});

describe('passwordProblems', () => {
  it('รหัสผ่านที่ครบเงื่อนไขไม่มีปัญหา', () => {
    expect(passwordProblems('Abcdefg1')).toEqual([]);
  });

  it('บอกทุกเงื่อนไขที่ไม่ผ่าน', () => {
    expect(passwordProblems('abc')).toEqual([
      'อย่างน้อย 8 ตัวอักษร',
      'มีตัวเลขอย่างน้อย 1 ตัว',
      'มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว',
    ]);
  });
});

describe('newPasswordError', () => {
  it('ตรวจทั้งตอน reset และตอนเปลี่ยนรหัสผ่าน', () => {
    expect(NEW_PASSWORD_PATHS).toEqual(['/reset-password', '/change-password']);
  });

  it('รหัสใหม่ผ่านกฎ ไม่มี error', () => {
    expect(newPasswordError({ currentPassword: 'x', newPassword: 'Abcdefg1' })).toBeNull();
  });

  it('รหัสใหม่ไม่ผ่านกฎ บอกเงื่อนไขที่ขาด', () => {
    expect(newPasswordError({ newPassword: 'abcdefgh' })).toBe(
      'รหัสผ่านต้องมีตัวเลขอย่างน้อย 1 ตัว, มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว',
    );
  });

  it('ไม่มี newPassword ถือว่าไม่ผ่าน', () => {
    expect(newPasswordError({})).toContain('อย่างน้อย 8 ตัวอักษร');
    expect(newPasswordError(undefined)).not.toBeNull();
  });
});
