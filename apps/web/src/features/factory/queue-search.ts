import { z } from 'zod';
import type { CarrierId } from '@/features/mock/types';

const CARRIER_IDS = [
  'inter',
  'nim',
  'fuze',
  'store',
  'van',
] as const satisfies readonly CarrierId[];

/** Search params of the factory queue (/factory): which round and carrier tab is open */
export const factoryQueueSearchSchema = z.object({
  round: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  carrier: z.enum(CARRIER_IDS).optional().catch(undefined),
});

export type FactoryQueueSearch = z.infer<typeof factoryQueueSearchSchema>;
