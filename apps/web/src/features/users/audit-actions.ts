import type { AuditLogRow } from '@sahasa/shared';

interface ActionInfo {
  label: string;
  color: string;
}

/** audit_logs.action written by the API (auth and user admin so far) */
export const AUDIT_ACTIONS: Record<string, ActionInfo> = {
  'auth.login': { label: 'เข้าสู่ระบบ', color: 'green' },
  'auth.login_failed': { label: 'เข้าสู่ระบบไม่สำเร็จ', color: 'brand' },
  'auth.logout': { label: 'ออกจากระบบ', color: 'gray' },
  'auth.password_reset_requested': { label: 'ขอลิงก์ตั้งรหัสผ่าน', color: 'blue' },
  'auth.password_reset': { label: 'ตั้งรหัสผ่านใหม่', color: 'blue' },
  'auth.password_changed': { label: 'เปลี่ยนรหัสผ่าน', color: 'blue' },
  'user.created': { label: 'เพิ่มผู้ใช้', color: 'green' },
  'user.updated': { label: 'แก้ไขผู้ใช้', color: 'orange' },
  'user.activated': { label: 'เปิดใช้งานผู้ใช้', color: 'green' },
  'user.deactivated': { label: 'ปิดใช้งานผู้ใช้', color: 'brand' },
  'role.permissions_updated': { label: 'แก้สิทธิ์ Role', color: 'orange' },
};

/** Filter options: a group (prefix) or one action */
export const AUDIT_FILTERS = [
  { value: 'auth.', label: 'การเข้าสู่ระบบทั้งหมด' },
  { value: 'auth.login_failed', label: 'เข้าสู่ระบบไม่สำเร็จ' },
  { value: 'user.', label: 'การจัดการผู้ใช้' },
  { value: 'role.', label: 'การแก้สิทธิ์' },
];

const REASON: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  FORBIDDEN: 'บัญชีถูกปิดการใช้งาน',
};

export function actionInfo(action: string): ActionInfo {
  return AUDIT_ACTIONS[action] ?? { label: action, color: 'gray' };
}

function field(details: unknown, key: string): string | undefined {
  if (typeof details !== 'object' || details === null) return undefined;
  const value: unknown = Reflect.get(details, key);
  return typeof value === 'string' ? value : undefined;
}

/** Short Thai description of what happened */
export function auditDetail(row: AuditLogRow): string {
  const email = field(row.details, 'email');
  const reason = field(row.details, 'reason');
  const parts: string[] = [];
  if (row.entityType === 'user' && row.entityId) parts.push(`ผู้ใช้ #${row.entityId}`);
  if (row.entityType === 'role' && row.entityId) parts.push(`Role ${row.entityId}`);
  if (email) parts.push(email);
  if (reason) parts.push(REASON[reason] ?? reason);
  if (row.action === 'user.updated' || row.action === 'user.created') {
    const role = field(row.details, 'role');
    if (role) parts.push(`Role ${role}`);
  }
  return parts.join(' · ') || '-';
}
