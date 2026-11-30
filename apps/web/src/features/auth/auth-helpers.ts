import { ApiError } from '@/lib/api-client';

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

function bodyField(body: unknown, key: 'code' | 'message'): string | undefined {
  if (typeof body !== 'object' || body === null) return undefined;
  const value: unknown = Reflect.get(body, key);
  return typeof value === 'string' ? value : undefined;
}

/** Thai message for an error from the auth endpoints */
export function authErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่อีกครั้ง';
  const code = bodyField(error.body, 'code');
  if (code === 'INVALID_TOKEN') return 'ลิงก์นี้หมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่';
  if (code === 'INVALID_PASSWORD') return 'รหัสผ่านปัจจุบันไม่ถูกต้อง';
  switch (error.status) {
    case 401:
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง';
    case 429:
      return 'ลองหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่';
    case 400:
    case 403: {
      // The API sends Thai messages for these (disabled account, password policy)
      const message = bodyField(error.body, 'message');
      return message && /[฀-๿]/.test(message) ? message : 'ข้อมูลไม่ถูกต้อง';
    }
    default:
      return 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
  }
}

/** Only same-site paths, so ?redirect= cannot send the user to another site */
export function safeRedirect(target: string | undefined): string {
  if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return '/';
  }
  if (target.startsWith('/login') || target.startsWith('/session-expired')) return '/';
  return target;
}

/** "sales01@sahasa.co.th" → "s***@sahasa.co.th" */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 1) return email;
  return `${email[0]}***${email.slice(at)}`;
}

/**
 * Remembers the last email used to log in or reset, for the "link sent" and
 * "session expired" pages. sessionStorage only (cleared with the tab), never the URL.
 */
const LAST_EMAIL_KEY = 'sahasa:last-email';

export const lastEmail = {
  get(): string | undefined {
    try {
      return sessionStorage.getItem(LAST_EMAIL_KEY) ?? undefined;
    } catch {
      return undefined;
    }
  },
  set(email: string) {
    try {
      sessionStorage.setItem(LAST_EMAIL_KEY, email.trim());
    } catch {
      // storage blocked: the pages still work without the prefilled email
    }
  },
};
