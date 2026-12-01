import type { CarrierId, MockOrder } from '@/features/mock/types';

export interface CarrierQueue {
  carrierId: CarrierId;
  total: number;
  /** Sent by sales (confirmed), waiting for the factory to accept */
  waiting: number;
  /** Accepted by the factory (in transit), waiting for the tracking number */
  accepted: number;
  /** Accepted out of all orders in the queue, 0–100 */
  progress: number;
}

const QUEUE_STATUSES: MockOrder['status'][] = ['confirmed', 'in_transit'];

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
    const waiting = count('confirmed');
    return {
      carrierId,
      total: mine.length,
      waiting,
      accepted: count('in_transit'),
      progress: mine.length === 0 ? 0 : Math.round(((mine.length - waiting) / mine.length) * 100),
    };
  });
}
