import { describe, expect, it } from 'vitest';
import type { MockOrder } from '@/features/mock/types';
import { factoryQueueSearchSchema } from './queue-search';
import { roundQueueByCarrier } from './round-summary';

type QueueOrder = Pick<MockOrder, 'status' | 'carrierId' | 'roundDate' | 'lines'>;

const line = (productId: string, qty: number) => ({ productId, name: productId, qty, price: 1 });

const order = (
  status: MockOrder['status'],
  carrierId: MockOrder['carrierId'],
  roundDate = '2026-11-29',
  lines: MockOrder['lines'] = [],
): QueueOrder => ({ status, carrierId, roundDate, lines });

describe('roundQueueByCarrier', () => {
  const orders = [
    order('confirmed', 'inter'),
    order('in_transit', 'inter'),
    order('in_transit', 'inter'),
    order('in_transit', 'inter'),
    order('cancelled', 'inter'),
    order('delivered', 'inter'),
    order('confirmed', 'inter', '2026-11-30'),
    order('confirmed', 'nim'),
  ];

  it('นับเฉพาะ Order ในคิวของรอบนั้น แยกตามขนส่งและสถานะ', () => {
    const [inter, nim, van] = roundQueueByCarrier(orders, '2026-11-29', ['inter', 'nim', 'van']);
    expect(inter).toEqual({
      carrierId: 'inter',
      total: 4,
      waiting: 1,
      accepted: 3,
      progress: 75,
      qty: {},
    });
    expect(nim?.total).toBe(1);
    expect(nim?.progress).toBe(0);
    expect(van).toMatchObject({ total: 0, progress: 0 });
  });
});

describe('roundQueueByCarrier · จำนวนชิ้น', () => {
  it('รวมจำนวนชิ้นของแต่ละสินค้าแยกตามขนส่ง ไม่นับ Order ยกเลิกหรือรอบอื่น', () => {
    const orders = [
      order('confirmed', 'inter', '2026-11-29', [line('P1', 10), line('P2', 2)]),
      order('in_transit', 'inter', '2026-11-29', [line('P1', 30)]),
      order('cancelled', 'inter', '2026-11-29', [line('P1', 99)]),
      order('confirmed', 'inter', '2026-11-30', [line('P1', 99)]),
      order('confirmed', 'nim', '2026-11-29', [line('P2', 5), line('P1', 0)]),
    ];
    const [inter, nim] = roundQueueByCarrier(orders, '2026-11-29', ['inter', 'nim']);
    expect(inter?.qty).toEqual({ P1: 40, P2: 2 });
    expect(nim?.qty).toEqual({ P2: 5 });
  });
});

describe('factoryQueueSearchSchema', () => {
  it('รับรอบและขนส่งที่ถูกต้อง และทิ้งค่าที่ไม่ถูกต้อง', () => {
    expect(factoryQueueSearchSchema.parse({ round: '2026-11-29', carrier: 'nim' })).toEqual({
      round: '2026-11-29',
      carrier: 'nim',
    });
    expect(factoryQueueSearchSchema.parse({ round: 'today', carrier: 'dhl' })).toEqual({});
  });

  it('รับจำนวนเต้าหู้/น้ำจิ้มเป็นตัวเลขหรือ over และทิ้งค่าที่ไม่ถูกต้อง', () => {
    expect(factoryQueueSearchSchema.parse({ tofu: 10, sauce: 'over' })).toEqual({
      tofu: 10,
      sauce: 'over',
    });
    expect(factoryQueueSearchSchema.parse({ tofu: -1, sauce: 'many' })).toEqual({});
  });
});
