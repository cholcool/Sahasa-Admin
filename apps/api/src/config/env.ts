import { z } from 'zod';

/** ตรวจ environment variable ตอนเริ่มแอป ถ้าขาดหรือผิดรูปแบบ แอปจะไม่ start */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().startsWith('mysql://'),
  CRON_SECRET: z.string().min(16),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

  // Better Auth: secret signs cookies/tokens; URL is the public origin of the API (same domain as web)
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default('http://localhost:3000'),
  // Vite dev server origin, allowed to call /api/auth during development
  WEB_ORIGIN: z.url().default('http://localhost:5173'),
  // Auto logout after this many idle minutes (SRS 1, Q44: 4 hours, decided 2026-12-01)
  SESSION_IDLE_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(24 * 60)
    .default(240),
  // Reverse proxies in front of the app (IPs or CIDRs, comma separated). Needed only when the
  // proxy sends a multi-hop X-Forwarded-For; without it rate limit falls back to one shared
  // bucket for everyone (see README "Deploy บน Hostinger")
  TRUSTED_PROXIES: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ),

  // SMTP for password reset mail (Hostinger mail). Without SMTP_HOST the link is only logged.
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  MAIL_FROM: z.string().default('Sahasa Admin <no-reply@localhost>'),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  return envSchema.parse(raw);
}
