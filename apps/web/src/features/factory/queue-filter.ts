import type { CarrierId, MockOrder, MockProduct } from '@/features/mock/types';
import { matchesPack, type PackLevel } from './packing-list';
import type { QueueStatus } from './queue-search';

export interface QueueFilter {
  q?: string;
  carrier?: CarrierId;
  status?: QueueStatus;
  /** Packing list level (from the factory dashboard modal) */
  tofu?: PackLevel;
  sauce?: PackLevel;
}

type QueueOrder = Pick<
  MockOrder,
  'orderNumber' | 'customerName' | 'recipientName' | 'phone' | 'carrierId' | 'status'
> &
  Partial<Pick<MockOrder, 'lines'>>;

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

/**
 * Orders of the round's queue that pass every filter except `skip` (used for option counts).
 * `products` tells tofu from sauce for the packing-list filter.
 */
export function filterQueue<T extends QueueOrder>(
  orders: T[],
  filter: QueueFilter,
  skip?: keyof QueueFilter,
  products: Pick<MockProduct, 'id' | 'kind'>[] = [],
): T[] {
  const pack = { tofu: filter.tofu, sauce: filter.sauce };
  return orders.filter(
    (o) =>
      (skip === 'q' || !filter.q || matchesQueueText(o, filter.q)) &&
      (skip === 'carrier' || !filter.carrier || o.carrierId === filter.carrier) &&
      (skip === 'status' || !filter.status || o.status === filter.status) &&
      matchesPack({ lines: o.lines ?? [] }, pack, products),
  );
}
