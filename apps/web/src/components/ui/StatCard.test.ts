import { describe, expect, it } from 'vitest';
import { statGridCols } from './StatCard';

describe('statGridCols', () => {
  it('มือถือ: 2 หรือ 4 การ์ดแบ่ง 2 คอลัมน์ นอกนั้นแถวละ 3', () => {
    expect(statGridCols(4).base).toBe(2);
    expect(statGridCols(2).base).toBe(2);
    expect(statGridCols(7).base).toBe(3);
    expect(statGridCols(5).base).toBe(3);
  });

  it('จอใหญ่: สถานะ 7 ค่าอยู่แถวเดียว และไม่เกินจำนวนการ์ด', () => {
    expect(statGridCols(7)).toEqual({ base: 3, sm: 4, lg: 7 });
    expect(statGridCols(3)).toEqual({ base: 3, sm: 3, lg: 3 });
  });
});
