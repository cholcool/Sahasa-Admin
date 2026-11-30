import { ApiError } from './api-client';

const THAI = /[฀-๿]/;

/** Strips the "field: " prefix NestJS adds to validation messages */
function clean(message: string): string {
  return message.replace(/^[\w.[\]]+:\s*/, '');
}

/**
 * Thai message to show for a failed API call. Uses the API's own message when it is
 * Thai (our services and shared zod schemas), otherwise a generic one per status.
 */
export function apiErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'เชื่อมต่อระบบไม่ได้ กรุณาลองใหม่อีกครั้ง';
  const body = error.body;
  const raw: unknown =
    typeof body === 'object' && body !== null ? Reflect.get(body, 'message') : undefined;
  const messages = (Array.isArray(raw) ? raw : [raw]).filter(
    (m): m is string => typeof m === 'string' && THAI.test(m),
  );
  if (messages.length > 0) return [...new Set(messages.map(clean))].join(' · ');
  switch (error.status) {
    case 400:
      return 'ข้อมูลไม่ถูกต้อง';
    case 401:
      return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบอีกครั้ง';
    case 403:
      return 'คุณไม่มีสิทธิ์ทำรายการนี้';
    case 404:
      return 'ไม่พบข้อมูล';
    case 409:
      return 'ข้อมูลซ้ำกับที่มีอยู่แล้ว';
    default:
      return 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง';
  }
}
