import { z } from 'zod';
import type { CarrierId } from '@/features/mock/types';

const CARRIER_IDS = [
  'inter',
  'nim',
  'fuze',
  'store',
  'van',
] as const satisfies readonly CarrierId[];

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

const packLevel = z
  .union([z.number().int().min(0).max(9999), z.literal('over')])
  .optional()
  .catch(undefined);

/** Statuses that appear in the factory queue (the status filter offers these) */
export const QUEUE_STATUSES = ['confirmed', 'in_transit', 'cancelled'] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];

/** Search params of the factory queue (/factory): round, and the filters like the order list */
export const factoryQueueSearchSchema = z.object({
  round: isoDate,
  carrier: z.enum(CARRIER_IDS).optional().catch(undefined),
  /** Order number, customer, recipient or phone */
  q: z.string().trim().max(100).optional().catch(undefined),
  status: z.enum(QUEUE_STATUSES).optional().catch(undefined),
  /** Packing list: tofu pieces and sauce sets per order ('over' = above PACK_MAX) */
  tofu: packLevel,
  sauce: packLevel,
});

export type FactoryQueueSearch = z.infer<typeof factoryQueueSearchSchema>;
