import {
  MENU_CODES,
  type AuditLogRow,
  type MeResponse,
  type MenuCode,
  type MenuPermission,
  type RoleRow,
  type UserRow,
} from '@sahasa/shared';

/**
 * In-browser stand-in for the NestJS API, used by `pnpm dev:mock` (vite --mode mock)
 * so the web app runs without the API or a database. `api()` calls `mockFetch`
 * instead of `fetch` in that mode. State is kept in localStorage.
 *
 * Sign in with any password and one of the emails in MOCK_USERS (e.g. admin@sahasa.test).
 */

const STORAGE_KEY = 'sahasa-mock-api';
const IDLE_MINUTES = 240;

const MENU_PATH: Record<MenuCode, string> = {
  dashboard: '/',
  orders: '/orders',
  customers: '/customers',
  factory: '/factory',
  shipments: '/shipments',
  payments: '/payments',
  accounting: '/accounting',
  reports: '/reports',
  platforms: '/platforms',
  master: '/master',
  users: '/users',
  settings: '/settings',
};

function perm(menu: MenuCode, all: boolean, view = all): MenuPermission {
  return {
    menu,
    view,
    create: all,
    edit: all,
    confirm: all,
    cancel: all,
    addAfterCutoff: all,
  };
}

/** Full access to `full`, view-only to `viewOnly`, nothing else */
function grant(full: MenuCode[], viewOnly: MenuCode[] = []): MenuPermission[] {
  return MENU_CODES.map((m) => perm(m, full.includes(m), full.includes(m) || viewOnly.includes(m)));
}

interface MockRole {
  code: string;
  name: string;
  description: string;
  permissions: MenuPermission[];
}

interface MockAccount extends Omit<UserRow, 'role'> {
  roleCode: string;
}

interface MockAuditEntry extends Omit<AuditLogRow, 'user'> {
  userId: string | null;
}

interface MockState {
  roles: MockRole[];
  users: MockAccount[];
  auditLogs: MockAuditEntry[];
  /** id of the signed-in user, null when signed out */
  sessionUserId: string | null;
}

function initialState(): MockState {
  const roles: MockRole[] = [
    {
      code: 'admin',
      name: 'Admin',
      description: 'ผู้ดูแลระบบ ทำได้ทุกอย่าง',
      permissions: grant([...MENU_CODES]),
    },
    // Other roles start with no permission, same as prisma/seed.sql (grant them on the roles page)
    {
      code: 'owner',
      name: 'Owner',
      description: 'เจ้าของ ทำได้ทุกอย่าง',
      permissions: grant([]),
    },
    {
      code: 'head',
      name: 'หัวหน้า',
      description: 'ดูได้ทุกเมนู อนุมัติและเพิ่มออเดอร์หลังตัดรอบ',
      permissions: grant([]),
    },
    {
      code: 'sales',
      name: 'Sales',
      description: 'รับและยืนยันออเดอร์ คีย์ข้อมูลส่ง',
      permissions: grant([]),
    },
    {
      code: 'factory',
      name: 'โรงงาน',
      description: 'ผู้จัดการผลิต รับออเดอร์เข้าผลิตและจัดส่ง',
      permissions: grant([]),
    },
    {
      code: 'accounting',
      name: 'บัญชี',
      description: 'รับเงิน ออกเอกสาร ส่งออก FlowAccount',
      permissions: grant([]),
    },
  ];
  const users: MockAccount[] = roles.map((r, i) => ({
    id: `mock-user-${i + 1}`,
    email: `${r.code}@sahasa.test`,
    username: r.code,
    name: `ทดสอบ ${r.name}`,
    roleCode: r.code,
    isActive: true,
    lastLoginAt: null,
  }));
  return { roles, users, auditLogs: [], sessionUserId: null };
}

let state: MockState | null = null;

function load(): MockState {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw) as MockState;
  } catch {
    state = null;
  }
  state ??= initialState();
  return state;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep working in memory
  }
}

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

const unauthorized = () => json(401, { statusCode: 401, message: 'Unauthorized' });
const notFound = () => json(404, { statusCode: 404, message: 'ไม่พบข้อมูล' });

function toUserRow(s: MockState, u: MockAccount): UserRow {
  const role = s.roles.find((r) => r.code === u.roleCode);
  const { roleCode, ...rest } = u;
  return { ...rest, role: { code: roleCode, name: role?.name ?? roleCode } };
}

function audit(s: MockState, action: string, entityType: string | null, entityId: string | null) {
  s.auditLogs.unshift({
    id: `mock-log-${Date.now()}-${s.auditLogs.length}`,
    at: new Date().toISOString(),
    action,
    userId: s.sessionUserId,
    entityType,
    entityId,
    ipAddress: '127.0.0.1',
    details: null,
  });
}

function page<T>(items: T[], params: URLSearchParams, defaultSize: number) {
  const pageNo = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = Number(params.get('pageSize')) || defaultSize;
  const start = (pageNo - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page: pageNo,
    pageSize,
  };
}

function readBody(init?: RequestInit): Record<string, unknown> {
  if (typeof init?.body !== 'string') return {};
  try {
    const parsed: unknown = JSON.parse(init.body);
    return typeof parsed === 'object' && parsed !== null ? { ...parsed } : {};
  } catch {
    return {};
  }
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Answers `/api${path}` like the real API would */
export async function mockFetch(path: string, init?: RequestInit): Promise<Response> {
  // Small delay so loading states still show up
  await new Promise((r) => setTimeout(r, 150));
  const s = load();
  const url = new URL(path, 'http://mock');
  const method = (init?.method ?? 'GET').toUpperCase();
  const body = readBody(init);
  const route = `${method} ${url.pathname}`;
  const me = s.users.find((u) => u.id === s.sessionUserId && u.isActive);

  try {
    // ── Auth (Better Auth endpoints) ──
    if (route === 'POST /auth/sign-in/email') {
      const email = str(body.email).toLowerCase();
      const user = s.users.find((u) => u.email === email && u.isActive);
      if (!user || !str(body.password)) {
        audit(s, 'auth.login_failed', 'user', user?.id ?? null);
        return json(401, {
          code: 'INVALID_EMAIL_OR_PASSWORD',
          message: 'Invalid email or password',
        });
      }
      s.sessionUserId = user.id;
      user.lastLoginAt = new Date().toISOString();
      audit(s, 'auth.login', 'user', user.id);
      return json(200, { redirect: false, token: 'mock', user: { id: user.id, email } });
    }
    if (route === 'POST /auth/sign-out') {
      if (me) audit(s, 'auth.logout', 'user', me.id);
      s.sessionUserId = null;
      return json(200, { success: true });
    }
    if (route === 'GET /auth/get-session') {
      return json(200, me ? { session: { userId: me.id }, user: { id: me.id } } : null);
    }
    if (route === 'POST /auth/request-password-reset') return json(200, { status: true });
    if (route === 'POST /auth/reset-password') return json(200, { status: true });
    if (route === 'POST /auth/change-password') {
      if (!me) return unauthorized();
      audit(s, 'auth.password_changed', 'user', me.id);
      return json(200, { token: 'mock' });
    }

    // Everything below needs a session
    if (!me) return unauthorized();

    if (route === 'GET /me') {
      const role = s.roles.find((r) => r.code === me.roleCode);
      const res: MeResponse = {
        user: { id: me.id, email: me.email, username: me.username, name: me.name },
        role: { code: me.roleCode, name: role?.name ?? me.roleCode },
        permissions: (role?.permissions ?? [])
          .filter((p) => p.view)
          .map((p) => ({ ...p, path: MENU_PATH[p.menu] })),
        session: { idleMinutes: IDLE_MINUTES },
      };
      return json(200, res);
    }

    // ── Users ──
    if (route === 'GET /users') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const role = url.searchParams.get('role');
      const rows = s.users
        .filter((u) => !role || u.roleCode === role)
        .filter((u) => !q || [u.name, u.email, u.username].some((v) => v.toLowerCase().includes(q)))
        .map((u) => toUserRow(s, u));
      return json(200, page(rows, url.searchParams, 50));
    }
    if (route === 'POST /users') {
      const email = str(body.email).trim().toLowerCase();
      const username = str(body.username).trim();
      if (s.users.some((u) => u.email === email || u.username === username)) {
        return json(409, { statusCode: 409, message: 'อีเมลหรือชื่อผู้ใช้นี้มีอยู่แล้ว' });
      }
      const user: MockAccount = {
        id: `mock-user-${Date.now()}`,
        email,
        username,
        name: str(body.name).trim(),
        roleCode: str(body.roleCode),
        isActive: true,
        lastLoginAt: null,
      };
      s.users.push(user);
      audit(s, 'user.create', 'user', user.id);
      return json(201, toUserRow(s, user));
    }
    const userMatch = /^\/users\/([^/]+)(\/password-reset)?$/.exec(url.pathname);
    if (userMatch) {
      const user = s.users.find((u) => u.id === decodeURIComponent(userMatch[1]));
      if (!user) return notFound();
      if (method === 'POST' && userMatch[2]) {
        audit(s, 'user.password_reset_sent', 'user', user.id);
        return json(204, undefined);
      }
      if (method === 'PATCH') {
        if (typeof body.email === 'string') user.email = body.email.trim().toLowerCase();
        if (typeof body.username === 'string') user.username = body.username.trim();
        if (typeof body.name === 'string') user.name = body.name.trim();
        if (typeof body.roleCode === 'string') user.roleCode = body.roleCode;
        if (typeof body.isActive === 'boolean') user.isActive = body.isActive;
        audit(s, 'user.update', 'user', user.id);
        return json(200, toUserRow(s, user));
      }
    }

    // ── Roles ──
    if (route === 'GET /roles') {
      const rows: RoleRow[] = s.roles.map((r) => ({
        code: r.code,
        name: r.name,
        description: r.description,
        locked: r.code === 'admin',
        userCount: s.users.filter((u) => u.roleCode === r.code).length,
        permissions: r.permissions,
      }));
      return json(200, rows);
    }
    const roleMatch = /^\/roles\/([^/]+)\/permissions$/.exec(url.pathname);
    if (roleMatch && method === 'PUT') {
      const role = s.roles.find((r) => r.code === decodeURIComponent(roleMatch[1]));
      if (!role) return notFound();
      if (role.code === 'admin')
        return json(403, { statusCode: 403, message: 'แก้สิทธิ์ของ Admin ไม่ได้' });
      if (Array.isArray(body.permissions)) role.permissions = body.permissions as MenuPermission[];
      audit(s, 'role.permissions_update', 'role', role.code);
      return json(200, {
        code: role.code,
        name: role.name,
        description: role.description,
        locked: false,
        userCount: s.users.filter((u) => u.roleCode === role.code).length,
        permissions: role.permissions,
      } satisfies RoleRow);
    }

    // ── Audit log ──
    if (route === 'GET /audit-logs') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      const action = url.searchParams.get('action') ?? '';
      const days = Number(url.searchParams.get('days')) || 0;
      const since = days ? Date.now() - days * 86_400_000 : 0;
      const rows: AuditLogRow[] = s.auditLogs
        .filter((l) => !action || l.action.startsWith(action))
        .filter((l) => !since || Date.parse(l.at) >= since)
        .map(({ userId, ...l }) => {
          const u = s.users.find((x) => x.id === userId);
          return { ...l, user: u ? { id: u.id, name: u.name, email: u.email } : null };
        })
        .filter(
          (l) =>
            !q ||
            [l.user?.name, l.user?.email, l.entityId].some((v) => v?.toLowerCase().includes(q)),
        );
      return json(200, page(rows, url.searchParams, 30));
    }

    // ── Orders (pages use the localStorage mock DB for now) ──
    if (route === 'GET /orders') return json(200, page([], url.searchParams, 50));

    if (route === 'GET /health') return json(200, { status: 'ok', db: 'mock' });

    return notFound();
  } finally {
    save();
  }
}
