import type { CarrierId, MockOrder } from '@/features/mock/types';
import type { QueueStatus } from './queue-search';

export interface QueueFilter {
  q?: string;
  carrier?: CarrierId;
  status?: QueueStatus;
}

type QueueOrder = Pick<
  MockOrder,
  'orderNumber' | 'customerName' | 'recipientName' | 'phone' | 'carrierId' | 'status'
>;

/** Text search over order number, customer, recipient and phone (dashes in phones ignored) */
export function matchesQueueText(o: QueueOrder, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const digits = needle.replace(/-/g, '');
  return (
    [o.orderNumber, o.customerName, o.recipientName ?? ''].some((v) =>
      v.toLowerCase().includes(needle),
    ) ||
    (digits.length > 0 && o.phone.replace(/-/g, '').includes(digits))
  );
}

/** Orders of the round's queue that pass every filter except `skip` (used for option counts) */
export function filterQueue<T extends QueueOrder>(
  orders: T[],
  filter: QueueFilter,
  skip?: keyof QueueFilter,
): T[] {
  return orders.filter(
    (o) =>
      (skip === 'q' || !filter.q || matchesQueueText(o, filter.q)) &&
      (skip === 'carrier' || !filter.carrier || o.carrierId === filter.carrier) &&
      (skip === 'status' || !filter.status || o.status === filter.status),
  );
}
