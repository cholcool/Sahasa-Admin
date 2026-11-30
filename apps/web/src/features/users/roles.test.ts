import type { MenuPermission } from '@sahasa/shared';
import { describe, expect, it } from 'vitest';
import { roleColor, setPermission } from './roles';

const row = (menu: MenuPermission['menu'], view = false): MenuPermission => ({
  menu,
  view,
  create: false,
  edit: false,
  confirm: false,
  cancel: false,
  addAfterCutoff: false,
});

describe('setPermission', () => {
  it('ให้สิทธิ์อื่นแล้วได้สิทธิ์ดูด้วย', () => {
    const [orders] = setPermission([row('orders')], 'orders', 'create', true);
    expect(orders).toMatchObject({ view: true, create: true });
  });

  it('ปิดสิทธิ์ดูแล้วสิทธิ์อื่นของเมนูนั้นปิดทั้งหมด', () => {
    const start = setPermission([row('orders')], 'orders', 'edit', true);
    expect(setPermission(start, 'orders', 'view', false)[0]).toEqual(row('orders'));
  });

  it('ไม่แตะเมนูอื่น และไม่แก้ array เดิม', () => {
    const before = [row('orders'), row('users', true)];
    const after = setPermission(before, 'orders', 'view', true);
    expect(after[1]).toBe(before[1]);
    expect(before[0]?.view).toBe(false);
  });
});

describe('roleColor', () => {
  it('Role ที่ไม่รู้จักเป็นสีเทา', () => {
    expect(roleColor('admin')).toBe('brand');
    expect(roleColor('e2e-x')).toBe('gray');
  });
});
