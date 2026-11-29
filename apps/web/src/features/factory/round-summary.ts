import type { CarrierId, MockOrder } from '@/features/mock/types';

export interface CarrierQueue {
  carrierId: CarrierId;
  total: number;
  /** Confirmed by sales, waiting for the factory to accept */
  waiting: number;
  inProduction: number;
  readyToShip: number;
  /** Accepted or later out of all orders in the queue, 0–100 */
  progress: number;
}

const QUEUE_STATUSES: MockOrder['status'][] = [
  'awaiting_confirm',
  'in_production',
  'ready_to_ship',
];

/**
 * Factory queue of one ship round split by carrier, for the factory dashboard cards.
 * Same orders as the /factory queue page (cancelled orders are left out).
 */
export function roundQueueByCarrier(
  orders: Pick<MockOrder, 'status' | 'carrierId' | 'roundDate'>[],
  roundDate: string,
  carrierIds: CarrierId[],
): CarrierQueue[] {
  const queue = orders.filter(
    (o) => o.roundDate === roundDate && QUEUE_STATUSES.includes(o.status),
  );
  return carrierIds.map((carrierId) => {
    const mine = queue.filter((o) => o.carrierId === carrierId);
    const count = (s: MockOrder['status']) => mine.filter((o) => o.status === s).length;
    const waiting = count('awaiting_confirm');
    return {
      carrierId,
      total: mine.length,
      waiting,
      inProduction: count('in_production'),
      readyToShip: count('ready_to_ship'),
      progress: mine.length === 0 ? 0 : Math.round(((mine.length - waiting) / mine.length) * 100),
    };
  });
}
