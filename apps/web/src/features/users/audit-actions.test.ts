import type { AuditLogRow } from '@sahasa/shared';
import { describe, expect, it } from 'vitest';
import { actionInfo, auditDetail } from './audit-actions';

const row = (patch: Partial<AuditLogRow>): AuditLogRow => ({
  id: '1',
  at: '2026-12-01T00:00:00.000Z',
  action: 'auth.login',
  user: null,
  entityType: null,
  entityId: null,
  ipAddress: null,
  details: null,
  ...patch,
});

describe('auditDetail', () => {
  it('login ไม่สำเร็จ แสดงอีเมลและเหตุผลภาษาไทย', () => {
    expect(
      auditDetail(
        row({
          action: 'auth.login_failed',
          details: { email: 'a@b.test', reason: 'INVALID_EMAIL_OR_PASSWORD' },
        }),
      ),
    ).toBe('a@b.test · อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  });

  it('การจัดการผู้ใช้ แสดงผู้ใช้ที่ถูกแก้', () => {
    expect(
      auditDetail(
        row({
          action: 'user.updated',
          entityType: 'user',
          entityId: '7',
          details: { role: 'sales' },
        }),
      ),
    ).toBe('ผู้ใช้ #7 · Role sales');
  });

  it('ไม่มีรายละเอียด', () => {
    expect(auditDetail(row({}))).toBe('-');
  });
});

describe('actionInfo', () => {
  it('action ที่ไม่รู้จักแสดงชื่อเดิม', () => {
    expect(actionInfo('auth.login').label).toBe('เข้าสู่ระบบ');
    expect(actionInfo('order.x')).toEqual({ label: 'order.x', color: 'gray' });
  });
});
