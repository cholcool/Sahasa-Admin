import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef } from 'react';
import { authApi, meQuery } from './api';
import { isUnauthorized, lastEmail } from './auth-helpers';
import { KEEP_ALIVE_INTERVAL_MS } from './session-timeout';

/** The logged-in user; `_app` loads it in beforeLoad, so it is always there inside the app */
export function useMe() {
  return useSuspenseQuery(meQuery).data;
}

/**
 * True while useLogout runs: clearing the cache makes /me answer 401, which must not be
 * mistaken for an expired session (module scope so every hook instance sees it).
 */
let signingOut = false;

/**
 * Ends the session and leaves the app. `expired` goes to the "session expired" login
 * with the email prefilled, otherwise to the normal login page.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useCallback(
    async ({ expired = false, returnTo }: { expired?: boolean; returnTo?: string } = {}) => {
      if (signingOut) return;
      signingOut = true;
      try {
        const me = queryClient.getQueryData(meQuery.queryKey);
        if (me) lastEmail.set(me.user.email);
        try {
          await authApi.signOut();
        } catch {
          // Already signed out on the server (e.g. expired); leaving the app is what matters
        }
        // Drop every cached response so the next user never sees this user's data
        queryClient.clear();
        await navigate(
          expired
            ? { to: '/session-expired', search: { redirect: returnTo } }
            : { to: '/login', search: {} },
        );
      } finally {
        signingOut = false;
      }
    },
    [queryClient, navigate],
  );
}

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Keeps the server session in step with the user inside the app:
 * - activity pings /api/auth/get-session at most once a minute, so a user working on
 *   screens that do not call the API yet is not logged out by the server
 * - any API call or ping that answers 401 means the session is gone: go to "session expired"
 */
export function useSessionWatch() {
  const queryClient = useQueryClient();
  const logout = useLogout();
  // 0 = no ping yet; the first activity pings, which is cheap (refreshes at most once a minute)
  const lastPing = useRef(0);
  const expiring = useRef(false);

  const expire = useCallback(() => {
    if (expiring.current || signingOut) return;
    expiring.current = true;
    // Come back to the same page after logging in again
    void logout({ expired: true, returnTo: `${location.pathname}${location.search}` });
  }, [logout]);

  useEffect(() => {
    const onError = (error: unknown) => {
      if (isUnauthorized(error)) expire();
    };
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onError(event.action.error);
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'error') onError(event.action.error);
    });
    return () => {
      unsubscribeQueries();
      unsubscribeMutations();
    };
  }, [queryClient, expire]);

  useEffect(() => {
    const onActivity = () => {
      if (Date.now() - lastPing.current < KEEP_ALIVE_INTERVAL_MS) return;
      lastPing.current = Date.now();
      authApi
        .getSession()
        .then((session) => {
          if (!session) expire();
        })
        .catch((error: unknown) => {
          if (isUnauthorized(error)) expire();
        });
    };
    for (const name of ACTIVITY_EVENTS)
      window.addEventListener(name, onActivity, { passive: true });
    return () => {
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity);
    };
  }, [expire]);
}
