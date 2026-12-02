import { describe, expect, it } from 'vitest';
import type { MockOrder } from '@/features/mock/types';
import { filterQueue, matchesQueueText } from './queue-filter';

const order = (
  orderNumber: string,
  carrierId: MockOrder['carrierId'],
  status: MockOrder['status'],
  customerName = 'ร้านเจ๊หมวย',
  phone = '081-234-5678',
  recipientName?: string,
) => ({ orderNumber, carrierId, status, customerName, phone, recipientName });

const orders = [
  order('ORD-000001', 'inter', 'confirmed'),
  order('ORD-000002', 'nim', 'in_transit', 'ครัวป้าศรี', '089-000-1111', 'ป้าศรี'),
  order('ORD-000003', 'inter', 'cancelled', 'คุณต้น'),
];

describe('filterQueue', () => {
  it('กรองตามขนส่งและสถานะพร้อมกัน', () => {
    expect(filterQueue(orders, { carrier: 'inter' }).map((o) => o.orderNumber)).toEqual([
      'ORD-000001',
      'ORD-000003',
    ]);
    expect(filterQueue(orders, { carrier: 'inter', status: 'confirmed' })).toHaveLength(1);
  });

  it('skip ใช้นับจำนวนในตัวเลือก: ไม่สนตัวกรองของช่องนั้นเอง', () => {
    expect(filterQueue(orders, { carrier: 'inter' }, 'carrier')).toHaveLength(3);
  });
});

describe('matchesQueueText', () => {
  it('ค้นจากเลข Order ชื่อลูกค้า ชื่อผู้รับ และเบอร์โทร (ไม่สนขีด)', () => {
    expect(matchesQueueText(orders[0], 'ord-000001')).toBe(true);
    expect(matchesQueueText(orders[1], 'ป้าศรี')).toBe(true);
    expect(matchesQueueText(orders[1], '0890001111')).toBe(true);
    expect(matchesQueueText(orders[0], 'ไม่มี')).toBe(false);
  });
});
