import type { MenuCode, MenuPermission, PermissionAction } from '@sahasa/shared';

/** Badge colour per role code (unknown roles are gray) */
const ROLE_COLOR: Record<string, string> = {
  admin: 'brand',
  owner: 'gold',
  head: 'orange',
  sales: 'blue',
  factory: 'gray',
  accounting: 'green',
};

export function roleColor(code: string): string {
  return ROLE_COLOR[code] ?? 'gray';
}

/** Thai menu names (same as menus.name in prisma/seed.sql) */
export const MENU_LABEL: Record<MenuCode, string> = {
  dashboard: 'แดชบอร์ด',
  orders: 'ออเดอร์',
  customers: 'ลูกค้า',
  factory: 'โรงงาน',
  shipments: 'การจัดส่ง',
  payments: 'การรับเงิน',
  accounting: 'บัญชี',
  reports: 'รายงาน',
  platforms: 'เชื่อมต่อ Platform',
  master: 'ข้อมูลหลัก',
  users: 'ผู้ใช้และสิทธิ์',
  settings: 'ตั้งค่าระบบ',
};

/**
 * Sets one flag and keeps the row consistent: every other action needs "view",
 * so turning view off clears the rest and turning any action on also turns view on.
 */
export function setPermission(
  permissions: MenuPermission[],
  menu: MenuCode,
  action: PermissionAction,
  value: boolean,
): MenuPermission[] {
  return permissions.map((p) => {
    if (p.menu !== menu) return p;
    if (action === 'view' && !value) {
      return {
        ...p,
        view: false,
        create: false,
        edit: false,
        confirm: false,
        cancel: false,
        addAfterCutoff: false,
      };
    }
    return { ...p, [action]: value, ...(value && { view: true }) };
  });
}
