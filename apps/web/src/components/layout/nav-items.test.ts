import { describe, expect, it } from 'vitest';
import type { MenuCode, MenuPermission } from '@sahasa/shared';
import { canOpenPath, findNavMatch, NAV_ITEMS, visibleNavItems } from './nav-items';

describe('findNavMatch', () => {
  it('หน้าแรกและ dashboard ตาม role อยู่ใต้เมนูแดชบอร์ด', () => {
    expect(findNavMatch('/').item?.to).toBe('/');
    expect(findNavMatch('/dashboard/factory').item?.to).toBe('/');
  });

  it('เลือกเมนูย่อยที่ path ยาวที่สุด', () => {
    const { item, child } = findNavMatch('/orders/new');
    expect(item?.to).toBe('/orders');
    expect(child?.to).toBe('/orders/new');
  });

  it('หน้ารายละเอียดใช้เมนูย่อยหลักของ section', () => {
    expect(findNavMatch('/orders/ORD-000128').child?.to).toBe('/orders');
  });

  it('ไม่สับสน path ที่ขึ้นต้นเหมือนกัน', () => {
    expect(findNavMatch('/master/customers').child?.to).toBe('/master/customers');
    expect(findNavMatch('/unknown').item).toBeUndefined();
  });
});

const perm = (menu: MenuCode): MenuPermission => ({
  menu,
  view: true,
  create: false,
  edit: false,
  confirm: false,
  cancel: false,
  addAfterCutoff: false,
});

describe('visibleNavItems', () => {
  it('แสดงเฉพาะเมนูที่ Role มีสิทธิ์ดู', () => {
    const tos = visibleNavItems([perm('dashboard'), perm('orders'), perm('factory')]).map(
      (i) => i.to,
    );
    expect(tos).toEqual(['/', '/orders', '/factory']);
  });

  it('ไม่มีสิทธิ์เลย ไม่เห็นเมนูใด', () => {
    expect(visibleNavItems([])).toEqual([]);
  });

  it('ทุกเมนูผูกกับสิทธิ์', () => {
    expect(NAV_ITEMS.filter((i) => !i.menu).map((i) => i.to)).toEqual([]);
  });
});

describe('canOpenPath', () => {
  it('เปิดหน้าย่อยได้เมื่อดูเมนูของ section นั้นได้', () => {
    expect(canOpenPath([perm('orders')], '/orders/new')).toBe(true);
    expect(canOpenPath([perm('orders')], '/users/roles')).toBe(false);
    expect(canOpenPath([perm('dashboard')], '/dashboard/factory')).toBe(true);
  });
});
