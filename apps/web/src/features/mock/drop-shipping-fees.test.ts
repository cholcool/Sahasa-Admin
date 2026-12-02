import { describe, expect, it } from 'vitest';
import { dropShippingFees } from './drop-shipping-fees';
import { DEFAULT_SETTINGS, generateMockDb } from './generate';
import type { MockDb } from './types';

describe('dropShippingFees', () => {
  const fresh = generateMockDb({ ...DEFAULT_SETTINGS, seed: 7 }, '2026-12-02');

  it('ข้อมูลใหม่ไม่มีค่าส่งอยู่แล้ว คืนค่าเดิม', () => {
    expect(dropShippingFees(fresh)).toBe(fresh);
  });

  it('ข้อมูลเก่า: ตัดค่าส่งออกจากยอด Order เอกสาร และยอดโอน โดยยอดที่ได้รับไม่เปลี่ยน', () => {
    const order = fresh.orders.find((o) =>
      fresh.settlements.some((s) => s.orderNumber === o.orderNumber),
    )!;
    const settlement = fresh.settlements.find((s) => s.orderNumber === order.orderNumber)!;
    const legacy = {
      ...fresh,
      shippingRules: [],
      orders: fresh.orders.map((o) =>
        o === order ? { ...o, shippingFee: 150, total: o.total + 150 } : o,
      ),
      settlements: fresh.settlements.map((s) =>
        s === settlement ? { ...s, amount: s.amount + 150, shipping: -150 } : s,
      ),
    } as unknown as MockDb;

    const db = dropShippingFees(legacy);
    const migrated = db.orders.find((o) => o.orderNumber === order.orderNumber)!;
    expect(migrated.total).toBe(order.total);
    expect('shippingFee' in migrated).toBe(false);
    expect('shippingRules' in db).toBe(false);
    const payout = db.settlements.find((s) => s.orderNumber === order.orderNumber)!;
    expect(payout.amount).toBe(order.total);
    expect(payout.received).toBe(settlement.received);
    expect('shipping' in payout).toBe(false);
  });
});
