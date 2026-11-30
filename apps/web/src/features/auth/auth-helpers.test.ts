import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api-client';
import { authErrorMessage, isUnauthorized, maskEmail, safeRedirect } from './auth-helpers';

describe('authErrorMessage', () => {
  it('รหัสผ่านผิด', () => {
    expect(authErrorMessage(new ApiError(401, { code: 'INVALID_EMAIL_OR_PASSWORD' }))).toBe(
      'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
    );
  });

  it('บัญชีถูกปิด ใช้ข้อความภาษาไทยจาก API', () => {
    const message = 'บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ';
    expect(authErrorMessage(new ApiError(403, { message }))).toBe(message);
  });

  it('ข้อความภาษาอังกฤษจาก Better Auth ไม่แสดงให้ผู้ใช้', () => {
    expect(authErrorMessage(new ApiError(400, { message: 'Invalid body' }))).toBe('ข้อมูลไม่ถูกต้อง');
  });

  it('ลิงก์ reset หมดอายุ', () => {
    expect(authErrorMessage(new ApiError(400, { code: 'INVALID_TOKEN' }))).toContain('หมดอายุ');
  });

  it('รหัสผ่านปัจจุบันผิดตอนเปลี่ยนรหัส', () => {
    expect(authErrorMessage(new ApiError(400, { code: 'INVALID_PASSWORD' }))).toBe(
      'รหัสผ่านปัจจุบันไม่ถูกต้อง',
    );
  });

  it('ถูกจำกัดจำนวนครั้ง', () => {
    expect(authErrorMessage(new ApiError(429, ''))).toContain('รอสักครู่');
  });

  it('เชื่อมต่อไม่ได้', () => {
    expect(authErrorMessage(new TypeError('Failed to fetch'))).toContain('เชื่อมต่อระบบไม่ได้');
  });
});

describe('isUnauthorized', () => {
  it('เฉพาะ 401', () => {
    expect(isUnauthorized(new ApiError(401, null))).toBe(true);
    expect(isUnauthorized(new ApiError(403, null))).toBe(false);
    expect(isUnauthorized(new Error('x'))).toBe(false);
  });
});

describe('safeRedirect', () => {
  it('path ในเว็บเดียวกันใช้ได้', () => {
    expect(safeRedirect('/orders?page=2')).toBe('/orders?page=2');
  });

  it('ไม่ส่งไปเว็บอื่น', () => {
    expect(safeRedirect('https://evil.test')).toBe('/');
    expect(safeRedirect('//evil.test')).toBe('/');
    expect(safeRedirect('/\\evil.test')).toBe('/');
    expect(safeRedirect(undefined)).toBe('/');
  });

  it('ไม่วนกลับหน้า login', () => {
    expect(safeRedirect('/login')).toBe('/');
    expect(safeRedirect('/session-expired')).toBe('/');
  });
});

describe('maskEmail', () => {
  it('ซ่อนชื่อหน้า @', () => {
    expect(maskEmail('sales01@sahasa.co.th')).toBe('s***@sahasa.co.th');
  });

  it('ไม่ใช่อีเมล คืนค่าเดิม', () => {
    expect(maskEmail('abc')).toBe('abc');
  });
});
