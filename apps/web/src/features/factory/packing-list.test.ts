import { describe, expect, it } from 'vitest';
import { matchesPack, orderPack, packingList, packLevelText, packText } from './packing-list';

const products = [
  { id: 'TOFU', kind: 'tofu' as const },
  { id: 'SAUCE', kind: 'sauce' as const },
];

const line = (productId: string, qty: number) => ({ productId, name: productId, qty, price: 1 });
const order = (tofu: number, sauce: number) => ({
  lines: [line('TOFU', tofu), line('SAUCE', sauce)],
});

describe('orderPack', () => {
  it('รวมจำนวนตามชนิดสินค้า และจัดกลุ่มเกินเพดานเป็น over', () => {
    expect(orderPack(order(10, 6), products)).toEqual({ tofu: 10, sauce: 6 });
    expect(orderPack({ lines: [line('TOFU', 60), line('TOFU', 50)] }, products)).toEqual({
      tofu: 'over',
      sauce: 0,
    });
    expect(orderPack(order(100, 11), products)).toEqual({ tofu: 100, sauce: 'over' });
  });
});

describe('packingList', () => {
  it('นับจำนวนชุดต่อแบบ แสดงเฉพาะแบบที่มี เรียงเต้าหู้แล้วน้ำจิ้ม (over อยู่ท้าย)', () => {
    const orders = [
      order(30, 8),
      order(10, 6),
      order(10, 0),
      order(120, 2),
      order(10, 6),
      order(10, 15),
      order(30, 8),
      order(10, 0),
      order(10, 0),
    ];
    expect(packingList(orders, products)).toEqual([
      { tofu: 10, sauce: 0, count: 3 },
      { tofu: 10, sauce: 6, count: 2 },
      { tofu: 10, sauce: 'over', count: 1 },
      { tofu: 30, sauce: 8, count: 2 },
      { tofu: 'over', sauce: 2, count: 1 },
    ]);
  });

  it('ไม่มี Order ได้รายการว่าง', () => {
    expect(packingList([], products)).toEqual([]);
  });
});

describe('matchesPack', () => {
  it('ตรงทั้งเต้าหู้และน้ำจิ้ม หรือไม่ระบุข้างใดข้างหนึ่งก็ได้', () => {
    expect(matchesPack(order(10, 6), { tofu: 10, sauce: 6 }, products)).toBe(true);
    expect(matchesPack(order(10, 6), { tofu: 10, sauce: 0 }, products)).toBe(false);
    expect(matchesPack(order(150, 12), { tofu: 'over', sauce: 'over' }, products)).toBe(true);
    expect(matchesPack(order(10, 6), { tofu: 10 }, products)).toBe(true);
    expect(matchesPack(order(10, 6), {}, products)).toBe(true);
  });
});

describe('packLevelText', () => {
  it('แสดง >เพดาน เมื่อเป็น over', () => {
    expect(packLevelText(20, 'tofu')).toBe('20');
    expect(packLevelText('over', 'tofu')).toBe('>100');
    expect(packLevelText('over', 'sauce')).toBe('>10');
  });
});

describe('packText', () => {
  const catalog = [
    { kind: 'tofu' as const, shortName: 'เต้าหู้', unit: 'ชิ้น' },
    { kind: 'sauce' as const, shortName: 'น้ำจิ้ม', unit: 'ชุด' },
  ];
  it('ต่อข้อความเต้าหู้และน้ำจิ้ม ข้ามข้างที่ไม่ระบุหรือเป็น 0', () => {
    expect(packText({ tofu: 10, sauce: 6 }, catalog)).toBe('เต้าหู้ 10 ชิ้น · น้ำจิ้ม 6 ชุด');
    expect(packText({ tofu: 10, sauce: 0 }, catalog)).toBe('เต้าหู้ 10 ชิ้น');
    expect(packText({ tofu: 0, sauce: 2 }, catalog)).toBe('น้ำจิ้ม 2 ชุด');
    expect(packText({ tofu: 0, sauce: 0 }, catalog)).toBe('ไม่มีสินค้า');
    expect(packText({ tofu: 'over', sauce: 'over' }, catalog)).toBe('เต้าหู้ >100 ชิ้น · น้ำจิ้ม >10 ชุด');
    expect(packText({ sauce: 3 }, catalog)).toBe('น้ำจิ้ม 3 ชุด');
  });
});
