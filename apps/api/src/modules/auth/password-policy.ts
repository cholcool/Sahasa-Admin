/**
 * Password policy (SRS 2). Must match apps/web features/auth/password-rules.ts
 * until the rule moves to packages/shared.
 */
export const PASSWORD_MIN_LENGTH = 8;

export function passwordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < PASSWORD_MIN_LENGTH) problems.push('อย่างน้อย 8 ตัวอักษร');
  if (!/\d/.test(password)) problems.push('มีตัวเลขอย่างน้อย 1 ตัว');
  if (!/[A-Z]/.test(password)) problems.push('มีตัวอักษรพิมพ์ใหญ่อย่างน้อย 1 ตัว');
  return problems;
}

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
