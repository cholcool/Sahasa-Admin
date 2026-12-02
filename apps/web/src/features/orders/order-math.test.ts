import { describe, expect, it } from 'vitest';
import { lineTotal, orderTotals } from './order-math';

describe('lineTotal', () => {
  it('คูณจำนวนกับราคาต่อหน่วย', () => {
    expect(lineTotal({ qty: 5, price: 190 })).toBe(950);
  });

  it('ไม่มีปัญหาทศนิยมของ float', () => {
    expect(lineTotal({ qty: 3, price: 0.1 })).toBe(0.3);
  });

  it('จำนวนติดลบนับเป็นศูนย์', () => {
    expect(lineTotal({ qty: -2, price: 100 })).toBe(0);
  });
});

describe('orderTotals', () => {
  it('รวมยอดสินค้า ไม่มีค่าส่ง', () => {
    const totals = orderTotals([
      { qty: 5, price: 190 },
      { qty: 2, price: 125 },
    ]);
    expect(totals).toEqual({ items: 1200, itemsBeforeVat: 1200, vat: 0, total: 1200 });
  });

  it('ไม่มีสินค้ายอดเป็นศูนย์', () => {
    expect(orderTotals([]).total).toBe(0);
  });
});

describe('orderTotals กับ VAT', () => {
  const lines = [{ qty: 10, price: 23 }]; // 230 บาท

  it('No Vat: ไม่คำนวณ VAT', () => {
    expect(orderTotals(lines, 'none')).toMatchObject({ vat: 0, total: 230 });
  });

  it('Include Vat: 230 มี VAT รวมอยู่แล้ว 15.05 ยอดรวมไม่เปลี่ยน', () => {
    expect(orderTotals(lines, 'included')).toMatchObject({
      items: 230,
      itemsBeforeVat: 214.95,
      vat: 15.05,
      total: 230,
    });
  });

  it('Exclude Vat: บวก VAT 7% ของ 230 = 16.10 เข้าไปในยอด', () => {
    expect(orderTotals(lines, 'excluded')).toMatchObject({
      items: 230,
      itemsBeforeVat: 230,
      vat: 16.1,
      total: 246.1,
    });
  });

  it('ไม่มีสินค้า VAT เป็นศูนย์', () => {
    expect(orderTotals([], 'excluded')).toMatchObject({ vat: 0, total: 0 });
  });
});
