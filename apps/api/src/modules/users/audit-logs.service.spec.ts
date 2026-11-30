import { sinceThaiDays } from './audit-logs.service.js';
import { parseId } from './parse-id.js';

describe('sinceThaiDays', () => {
  // 2026-12-01 03:00 ICT = 2026-11-30 20:00 UTC
  const now = new Date('2026-11-30T20:00:00.000Z');

  it('วันนี้ = เที่ยงคืนเวลาไทยของวันนี้', () => {
    expect(sinceThaiDays(1, now).toISOString()).toBe('2026-11-30T17:00:00.000Z');
  });

  it('7 วันล่าสุด นับวันนี้ด้วย', () => {
    expect(sinceThaiDays(7, now).toISOString()).toBe('2026-11-24T17:00:00.000Z');
  });
});

describe('parseId', () => {
  it('รับเฉพาะเลขจำนวนเต็มบวก', () => {
    expect(parseId('42')).toBe(42n);
    expect(() => parseId('0')).toThrow('รหัสไม่ถูกต้อง');
    expect(() => parseId('abc')).toThrow('รหัสไม่ถูกต้อง');
    expect(() => parseId('1e3')).toThrow('รหัสไม่ถูกต้อง');
  });
});
