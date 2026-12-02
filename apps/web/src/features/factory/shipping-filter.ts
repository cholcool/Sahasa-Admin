import { z } from 'zod';
import type { MockOrder } from '@/features/mock/types';

export type ShipTab = 'wait' | 'done';

/** Search params of /factory/shipping: open tab (default รอเลข Tracking) and day (default today) */
export const shippingSearchSchema = z.object({
  tab: z.enum(['wait', 'done']).optional().catch(undefined),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

/**
 * Tab an order belongs to on `date`, or null when it is not listed that day:
 * - wait: accepted by the factory (in transit) for a round up to `date`, so older
 *   orders still missing a tracking number stay visible
 * - done: shipped (tracking recorded) on `date`
 */
export function shipTabOn(
  o: Pick<MockOrder, 'status' | 'roundDate' | 'shippedAt'>,
  date: string,
): ShipTab | null {
  if (o.status === 'in_transit') return o.roundDate <= date ? 'wait' : null;
  if (o.status === 'delivered') return o.shippedAt?.slice(0, 10) === date ? 'done' : null;
  return null;
}
