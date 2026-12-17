import { validateEnv } from './env.js';

const base = {
  DATABASE_URL: 'mysql://u:p@127.0.0.1:3306/db',
  CRON_SECRET: 'test-secret-at-least-16',
  BETTER_AUTH_SECRET: 'x'.repeat(32),
};

describe('validateEnv', () => {
  it('ค่าเริ่มต้น: session 4 ชั่วโมง และไม่มี proxy ที่เชื่อถือ', () => {
    const env = validateEnv(base);
    expect(env.SESSION_IDLE_MINUTES).toBe(240);
    expect(env.TRUSTED_PROXIES).toEqual([]);
  });

  it('TRUSTED_PROXIES คั่นด้วยจุลภาค ตัดช่องว่างและค่าว่าง', () => {
    expect(
      validateEnv({ ...base, TRUSTED_PROXIES: ' 10.0.0.1, 192.0.2.0/24 ,' }).TRUSTED_PROXIES,
    ).toEqual(['10.0.0.1', '192.0.2.0/24']);
  });
});
