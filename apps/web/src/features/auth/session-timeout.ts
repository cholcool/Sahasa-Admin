/**
 * Auto-logout timing (SRS 1). The idle time comes from the API (SESSION_IDLE_MINUTES via
 * /api/me, still pending client confirmation) so the web and the server use one setting.
 */
/** How long the warning countdown runs before logging out */
export const WARNING_SECONDS = 60;
/** The server refreshes the session at most once a minute, so log out a minute early */
const SERVER_REFRESH_MARGIN_SECONDS = 60;
/** How often activity may ping the server to keep the session alive (matches the API's updateAge) */
export const KEEP_ALIVE_INTERVAL_MS = 60_000;

/** Idle time before the warning shows, for a server session of `idleMinutes` */
export function idleWarningAfterMs(idleMinutes: number): number {
  const seconds = idleMinutes * 60 - SERVER_REFRESH_MARGIN_SECONDS - WARNING_SECONDS;
  return Math.max(60, seconds) * 1000;
}

/** 59 → "00:59", 125 → "02:05" */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
