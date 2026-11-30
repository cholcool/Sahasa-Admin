import { can, isStrongPassword, passwordProblems } from './auth.js';
import { createUserSchema } from './users.js';

describe('passwordProblems', () => {
  it('รหัสผ่านที่ครบเงื่อนไขไม่มีปัญหา', () => {
    expect(passwordProblems('Abcdefg1')).toEqual([]);
    expect(isStrongPassword('Abcdefg1')).toBe(true);
  });

  it('บอกทุกเงื่อนไขที่ไม่ผ่าน', () => {
    expect(passwordProblems('abc')).toEqual([
      'อย่างน้อย 8 ตัวอักษร',
      'มีตัวเลขอย่างน้อย 1 ตัว',
      'มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว',
    ]);
  });
});

describe('can', () => {
  const perms = [
    {
      menu: 'orders' as const,
      view: true,
      create: true,
      edit: false,
      confirm: false,
      cancel: false,
      addAfterCutoff: false,
    },
  ];

  it('ตรวจสิทธิ์ตามเมนูและ action', () => {
    expect(can(perms, 'orders')).toBe(true);
    expect(can(perms, 'orders', 'create')).toBe(true);
    expect(can(perms, 'orders', 'edit')).toBe(false);
    expect(can(perms, 'users')).toBe(false);
  });
});

describe('createUserSchema', () => {
  const base = {
    email: ' Sales@Sahasa.co.th ',
    username: 'sales01',
    name: 'Sales',
    roleCode: 'sales',
  };

  it('แปลงอีเมลเป็นตัวพิมพ์เล็ก และส่งอีเมลเชิญเป็นค่าเริ่มต้น', () => {
    expect(createUserSchema.parse(base)).toMatchObject({
      email: 'sales@sahasa.co.th',
      sendInvite: true,
    });
  });

  it('ไม่ส่งอีเมลเชิญต้องกำหนดรหัสผ่าน', () => {
    expect(createUserSchema.safeParse({ ...base, sendInvite: false }).success).toBe(false);
    expect(
      createUserSchema.safeParse({ ...base, sendInvite: false, password: 'Abcdefg1' }).success,
    ).toBe(true);
  });

  it('ชื่อผู้ใช้ต้องเป็นตัวอักษรอังกฤษหรือตัวเลข', () => {
    expect(createUserSchema.safeParse({ ...base, username: 'เซลส์' }).success).toBe(false);
  });
});
