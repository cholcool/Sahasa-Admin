import { describe, expect, it } from 'vitest';
import { formatCountdown, idleWarningAfterMs } from './session-timeout';

describe('formatCountdown', () => {
  it('แสดงนาทีและวินาทีสองหลัก', () => {
    expect(formatCountdown(59)).toBe('00:59');
    expect(formatCountdown(125)).toBe('02:05');
  });

  it('ค่าติดลบแสดงเป็นศูนย์', () => {
    expect(formatCountdown(-3)).toBe('00:00');
  });
});

describe('idleWarningAfterMs', () => {
  it('session 30 นาที เตือนที่ 28 นาที แล้วออกจากระบบที่ 29 นาที ก่อน server ตัด', () => {
    expect(idleWarningAfterMs(30)).toBe(28 * 60 * 1000);
  });

  it('ค่าน้อยมากยังรออย่างน้อย 1 นาที', () => {
    expect(idleWarningAfterMs(1)).toBe(60 * 1000);
  });
});
