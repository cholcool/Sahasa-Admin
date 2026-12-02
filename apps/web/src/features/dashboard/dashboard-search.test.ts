import { describe, expect, it } from 'vitest';
import { dashboardDateSearch, dashboardSearchSchema } from './dashboard-search';

describe('dashboardSearchSchema', () => {
  it('รับวันที่รูปแบบ YYYY-MM-DD และทิ้งค่าที่ผิด (กลับไปใช้วันนี้)', () => {
    expect(dashboardSearchSchema.parse({ date: '2026-12-01' })).toEqual({ date: '2026-12-01' });
    expect(dashboardSearchSchema.parse({ date: 'yesterday' })).toEqual({});
  });
});

describe('dashboardDateSearch', () => {
  it('เลือกวันนี้หรือล้างค่า ไม่ใส่ date ใน URL', () => {
    expect(dashboardDateSearch('2026-12-02', '2026-12-02')).toEqual({ date: undefined });
    expect(dashboardDateSearch(null, '2026-12-02')).toEqual({ date: undefined });
    expect(dashboardDateSearch('2026-12-01', '2026-12-02')).toEqual({ date: '2026-12-01' });
  });
});
