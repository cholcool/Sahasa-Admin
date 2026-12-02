import { z } from 'zod';

/**
 * Search params of both dashboard views (Sales/Admin and factory): the day the whole
 * page shows as ?date=YYYY-MM-DD. Missing or invalid = today.
 */
export const dashboardSearchSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
});

/** Search to set after picking a day: today is left out so the URL stays clean */
export function dashboardDateSearch(picked: string | null, today: string) {
  return { date: picked && picked !== today ? picked : undefined };
}
