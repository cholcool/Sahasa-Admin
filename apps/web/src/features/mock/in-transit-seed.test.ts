import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, generateMockDb } from './generate';
import { inTransitSeedInputs } from './in-transit-seed';

describe('inTransitSeedInputs', () => {
  const db = generateMockDb({ ...DEFAULT_SETTINGS, seed: 42 }, '2026-12-02');

  it('สร้าง 5 Order ของรอบวันที่ที่ส่งมา จากลูกค้าประจำช่องทาง Manual และกระจายขนส่ง', () => {
    const inputs = inTransitSeedInputs(db, '2026-12-02');
    expect(inputs).toHaveLength(5);
    expect(inputs.every((o) => o.roundDate === '2026-12-02')).toBe(true);
    expect(new Set(inputs.map((o) => o.carrierId)).size).toBeGreaterThan(1);
    expect(inputs.map((o) => o.carrierId)).not.toContain('store');
    for (const o of inputs) {
      const customer = db.customers.find((c) => c.id === o.customerId);
      expect(customer?.regular).toBe(true);
      expect(o.lines.every((l) => l.qty > 0 && l.price > 0)).toBe(true);
    }
  });

  it('ไม่มีลูกค้าให้เลือก ได้รายการว่าง', () => {
    expect(inTransitSeedInputs({ ...db, customers: [] }, '2026-12-02')).toEqual([]);
  });
});
