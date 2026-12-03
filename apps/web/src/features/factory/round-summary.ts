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
  /** Units to ship per product id (sum of line quantities) */
  qty: Record<string, number>;
}

const QUEUE_STATUSES: MockOrder['status'][] = ['confirmed', 'in_transit'];

/** Orders in the factory queue of one ship round (optionally one carrier), as on the dashboard cards */
export function roundQueueOrders<T extends Pick<MockOrder, 'status' | 'carrierId' | 'roundDate'>>(
  orders: T[],
  roundDate: string,
  carrierId?: CarrierId,
): T[] {
  return orders.filter(
    (o) =>
      o.roundDate === roundDate &&
      QUEUE_STATUSES.includes(o.status) &&
      (carrierId === undefined || o.carrierId === carrierId),
  );
}

/**
 * Factory queue of one ship round split by carrier, for the factory dashboard cards.
 * Same orders as the /factory queue page (cancelled orders are left out).
 */
export function roundQueueByCarrier(
  orders: Pick<MockOrder, 'status' | 'carrierId' | 'roundDate' | 'lines'>[],
  roundDate: string,
  carrierIds: CarrierId[],
): CarrierQueue[] {
  const queue = roundQueueOrders(orders, roundDate);
  return carrierIds.map((carrierId) => {
    const mine = queue.filter((o) => o.carrierId === carrierId);
    const count = (s: MockOrder['status']) => mine.filter((o) => o.status === s).length;
    const waiting = count('confirmed');
    const qty: Record<string, number> = {};
    for (const o of mine)
      for (const l of o.lines) if (l.qty > 0) qty[l.productId] = (qty[l.productId] ?? 0) + l.qty;
    return {
      carrierId,
      total: mine.length,
      waiting,
      accepted: count('in_transit'),
      progress: mine.length === 0 ? 0 : Math.round(((mine.length - waiting) / mine.length) * 100),
      qty,
    };
  });
}
