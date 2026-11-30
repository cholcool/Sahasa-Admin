import { z } from 'zod';

/** `menus.code` in apps/api/prisma/seed.sql: one per module, used for role permissions */
export const MENU_CODES = [
  'dashboard',
  'orders',
  'customers',
  'factory',
  'shipments',
  'payments',
  'accounting',
  'reports',
  'platforms',
  'master',
  'users',
  'settings',
] as const;
export const menuCodeSchema = z.enum(MENU_CODES);
export type MenuCode = z.infer<typeof menuCodeSchema>;

/** The six flags of `role_permissions` */
export const PERMISSION_ACTIONS = [
  'view',
  'create',
  'edit',
  'confirm',
  'cancel',
  'addAfterCutoff',
] as const;
export const permissionActionSchema = z.enum(PERMISSION_ACTIONS);
export type PermissionAction = z.infer<typeof permissionActionSchema>;

export const PERMISSION_ACTION_LABEL: Record<PermissionAction, string> = {
  view: 'ดู',
  create: 'สร้าง',
  edit: 'แก้ไข',
  confirm: 'ยืนยัน',
  cancel: 'ยกเลิก',
  addAfterCutoff: 'เพิ่มหลังตัดรอบ',
};

/** One role's permissions on one menu */
export const menuPermissionSchema = z.object({
  menu: menuCodeSchema,
  view: z.boolean(),
  create: z.boolean(),
  edit: z.boolean(),
  confirm: z.boolean(),
  cancel: z.boolean(),
  addAfterCutoff: z.boolean(),
});
export type MenuPermission = z.infer<typeof menuPermissionSchema>;

/** GET /api/me */
export interface MeResponse {
  user: { id: string; email: string; username: string; name: string };
  role: { code: string; name: string };
  /** Menus the role can view, in menu order */
  permissions: (MenuPermission & { path: string | null })[];
  /** SESSION_IDLE_MINUTES, so the web warns before the server ends an idle session */
  session: { idleMinutes: number };
}

/** Whether `permissions` (from /api/me) allow `action` on `menu` */
export function can(
  permissions: readonly MenuPermission[],
  menu: MenuCode,
  action: PermissionAction = 'view',
): boolean {
  return permissions.some((p) => p.menu === menu && p[action]);
}

/** Password policy (SRS 2), checked by the reset page and by the API */
export const PASSWORD_MIN_LENGTH = 8;

export interface PasswordRule {
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRule[] = [
  { label: 'อย่างน้อย 8 ตัวอักษร', test: (p) => p.length >= PASSWORD_MIN_LENGTH },
  { label: 'มีตัวเลขอย่างน้อย 1 ตัว', test: (p) => /\d/.test(p) },
  { label: 'มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว', test: (p) => /[A-Z]/.test(p) },
];

/** Labels of the rules the password breaks (empty when it is fine) */
export function passwordProblems(password: string): string[] {
  return PASSWORD_RULES.filter((r) => !r.test(password)).map((r) => r.label);
}

export function isStrongPassword(password: string): boolean {
  return passwordProblems(password).length === 0;
}
