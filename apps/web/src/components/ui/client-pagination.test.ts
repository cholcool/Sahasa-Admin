import { describe, expect, it } from 'vitest';
import { pageSlice } from './client-pagination';

const rows = Array.from({ length: 120 }, (_, i) => i + 1);

describe('pageSlice', () => {
  it('ตัดข้อมูลตามหน้าและจำนวนต่อหน้า', () => {
    expect(pageSlice(rows, 1, 50).items).toHaveLength(50);
    expect(pageSlice(rows, 3, 50).items).toEqual(rows.slice(100));
  });

  it('หน้าเกินจำนวนจริงกลับไปหน้าสุดท้าย และข้อมูลว่างอยู่หน้า 1', () => {
    expect(pageSlice(rows, 9, 50).page).toBe(3);
    expect(pageSlice([], 4, 50)).toEqual({ page: 1, items: [] });
  });
});
