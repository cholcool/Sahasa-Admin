import { describe, expect, it } from 'vitest';
import { ApiError } from './api-client';
import { apiErrorMessage } from './api-errors';

describe('apiErrorMessage', () => {
  it('ใช้ข้อความภาษาไทยจาก API', () => {
    expect(apiErrorMessage(new ApiError(409, { message: 'อีเมลหรือชื่อผู้ใช้นี้มีอยู่แล้ว' }))).toBe(
      'อีเมลหรือชื่อผู้ใช้นี้มีอยู่แล้ว',
    );
  });

  it('รวมข้อความ validation และตัดชื่อช่องออก', () => {
    const error = new ApiError(400, { message: ['email: อีเมลไม่ถูกต้อง', 'name: กรุณากรอกชื่อ'] });
    expect(apiErrorMessage(error)).toBe('อีเมลไม่ถูกต้อง · กรุณากรอกชื่อ');
  });

  it('ข้อความอังกฤษใช้ข้อความกลางตาม status', () => {
    expect(apiErrorMessage(new ApiError(403, { message: 'Forbidden resource' }))).toBe(
      'คุณไม่มีสิทธิ์ทำรายการนี้',
    );
    expect(apiErrorMessage(new TypeError('Failed to fetch'))).toContain('เชื่อมต่อ');
  });
});
