import { describe, expect, it } from 'vitest';
import type { MockOrder } from '@/features/mock/types';
import { factoryQueueSearchSchema } from './queue-search';
import { roundQueueByCarrier } from './round-summary';

const order = (
  status: MockOrder['status'],
  carrierId: MockOrder['carrierId'],
  roundDate = '2026-11-29',
) => ({ status, carrierId, roundDate }) as Pick<MockOrder, 'status' | 'carrierId' | 'roundDate'>;

describe('roundQueueByCarrier', () => {
  const orders = [
    order('awaiting_confirm', 'inter'),
    order('in_production', 'inter'),
    order('ready_to_ship', 'inter'),
    order('ready_to_ship', 'inter'),
    order('cancelled', 'inter'),
    order('in_transit', 'inter'),
    order('awaiting_confirm', 'inter', '2026-11-30'),
    order('awaiting_confirm', 'nim'),
  ];

  it('นับเฉพาะ Order ในคิวของรอบนั้น แยกตามขนส่งและสถานะ', () => {
    const [inter, nim, van] = roundQueueByCarrier(orders, '2026-11-29', ['inter', 'nim', 'van']);
    expect(inter).toEqual({
      carrierId: 'inter',
      total: 4,
      waiting: 1,
      inProduction: 1,
      readyToShip: 2,
      progress: 75,
    });
    expect(nim?.total).toBe(1);
    expect(nim?.progress).toBe(0);
    expect(van).toMatchObject({ total: 0, progress: 0 });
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
});
