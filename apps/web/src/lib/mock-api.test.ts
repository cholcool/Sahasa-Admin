import type { MeResponse, Paged, UserRow } from '@sahasa/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
});

async function freshMock() {
  vi.resetModules();
  return (await import('./mock-api')).mockFetch;
}

const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

describe('mockFetch', () => {
  beforeEach(() => store.clear());

  it('ยังไม่ login: /me ตอบ 401', async () => {
    const mockFetch = await freshMock();
    expect((await mockFetch('/me')).status).toBe(401);
  });

  it('login ด้วยอีเมลที่ไม่มีในระบบไม่ผ่าน', async () => {
    const mockFetch = await freshMock();
    const res = await mockFetch('/auth/sign-in/email', post({ email: 'x@y.z', password: 'a' }));
    expect(res.status).toBe(401);
  });

  it('login เป็น admin แล้วได้ทุกเมนู และ logout แล้วกลับเป็น 401', async () => {
    const mockFetch = await freshMock();
    const login = await mockFetch(
      '/auth/sign-in/email',
      post({ email: 'admin@sahasa.test', password: 'x' }),
    );
    expect(login.status).toBe(200);
    const me = (await (await mockFetch('/me')).json()) as MeResponse;
    expect(me.role.code).toBe('admin');
    expect(me.permissions.every((p) => p.view && p.edit)).toBe(true);

    await mockFetch('/auth/sign-out', post({}));
    expect((await mockFetch('/me')).status).toBe(401);
  });

  it('สร้างผู้ใช้ใหม่แล้วค้นเจอ และอีเมลซ้ำได้ 409', async () => {
    const mockFetch = await freshMock();
    await mockFetch('/auth/sign-in/email', post({ email: 'admin@sahasa.test', password: 'x' }));
    const input = { email: 'new@sahasa.test', username: 'newbie', name: 'ใหม่', roleCode: 'sales' };
    expect((await mockFetch('/users', post(input))).status).toBe(201);
    expect((await mockFetch('/users', post(input))).status).toBe(409);
    const list = (await (await mockFetch('/users?q=newbie')).json()) as Paged<UserRow>;
    expect(list.items.map((u) => u.email)).toEqual(['new@sahasa.test']);
  });
});
