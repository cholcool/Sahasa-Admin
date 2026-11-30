import { passwordProblems } from '@sahasa/shared';

// Password rules live in packages/shared (PASSWORD_RULES), the same ones the web shows
export { PASSWORD_MIN_LENGTH, passwordProblems } from '@sahasa/shared';

/** Better Auth endpoints that accept a `newPassword` from the client */
export const NEW_PASSWORD_PATHS: readonly string[] = ['/reset-password', '/change-password'];

/** Error message for a request body whose `newPassword` breaks the policy, or null when it is fine */
export function newPasswordError(body: unknown): string | null {
  const newPassword =
    typeof body === 'object' && body !== null && 'newPassword' in body
      ? body.newPassword
      : undefined;
  const problems = passwordProblems(typeof newPassword === 'string' ? newPassword : '');
  return problems.length > 0 ? `รหัสผ่านต้อง${problems.join(', ')}` : null;
}
