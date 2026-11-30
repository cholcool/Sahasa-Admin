import type { MeResponse } from '@sahasa/shared';
import { queryOptions } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

/** The logged-in user. Fails with ApiError 401 when there is no session. */
export const meQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: () => api<MeResponse>('/me'),
  staleTime: Infinity,
  retry: false,
});

const post = <T>(path: string, body: unknown) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(body) });

/** Better Auth endpoints under /api/auth (see apps/api auth.factory.ts) */
export const authApi = {
  signIn: (email: string, password: string) =>
    post<unknown>('/auth/sign-in/email', { email: email.trim(), password }),
  signOut: () => post<unknown>('/auth/sign-out', {}),
  requestPasswordReset: (email: string) =>
    post<unknown>('/auth/request-password-reset', {
      email: email.trim(),
      redirectTo: '/reset-password',
    }),
  resetPassword: (token: string, newPassword: string) =>
    post<unknown>('/auth/reset-password', { token, newPassword }),
  /** Signs out every other device; this browser gets a new session cookie */
  changePassword: (currentPassword: string, newPassword: string) =>
    post<unknown>('/auth/change-password', {
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    }),
  /** Refreshes the session when it is older than a minute; null when it has expired */
  getSession: () => api<{ session: unknown } | null>('/auth/get-session'),
};
