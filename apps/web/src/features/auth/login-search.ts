import { z } from 'zod';

/** ?redirect= on /login and /session-expired: the page to return to after logging in */
export const loginSearchSchema = z.object({ redirect: z.string().optional() });
