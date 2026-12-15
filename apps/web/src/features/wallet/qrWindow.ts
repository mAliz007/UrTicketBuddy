export interface QrWindowState {
  windowIndex: number;
  secondsRemaining: number;
  progressPercent: number;
}

export interface ServerQrWindowParams {
  expiresAt: string;
  windowSeconds?: number;
  nowMs?: number;
  serverClockOffsetMs?: number;
}

export interface ServerQrWindowState extends QrWindowState {
  remainingMs: number;
}

/**
 * Aligns client QR refresh countdown to a 30-second TOTP/HMAC window:
 * window = floor(unixSeconds / windowSeconds).
 */
export function computeQrWindow(
  nowMs = Date.now(),
  windowSeconds = 30,
): QrWindowState {
  const safeWindowSec = windowSeconds > 0 ? windowSeconds : 30;
  const unixSeconds = Math.floor(nowMs / 1000);
  const windowIndex = Math.floor(unixSeconds / safeWindowSec);
  const elapsed = unixSeconds % safeWindowSec;
  const secondsRemaining = safeWindowSec - elapsed;
  const progressPercent = Math.round((secondsRemaining / safeWindowSec) * 100);
  return {
    windowIndex,
    secondsRemaining,
    progressPercent,
  };
}

/**
 * Computes QR countdown and remaining milliseconds directly from the backend's
 * authoritative `expiresAt` ISO timestamp and `windowSeconds`, compensating for
 * client/server clock skew via `serverClockOffsetMs` (serverDateMs - clientNowMs).
 */
export function computeServerQrWindow({
  expiresAt,
  windowSeconds = 30,
  nowMs = Date.now(),
  serverClockOffsetMs = 0,
}: ServerQrWindowParams): ServerQrWindowState {
  const safeWindowSec = windowSeconds > 0 ? windowSeconds : 30;
  const expiresAtMs = Date.parse(expiresAt);
  if (Number.isNaN(expiresAtMs)) {
    const fallback = computeQrWindow(nowMs, safeWindowSec);
    return {
      ...fallback,
      remainingMs: fallback.secondsRemaining * 1000,
    };
  }

  const estimatedServerNowMs = nowMs + serverClockOffsetMs;
  const rawRemainingMs = expiresAtMs - estimatedServerNowMs;
  const remainingMs = Math.max(
    0,
    Math.min(safeWindowSec * 1000, rawRemainingMs),
  );
  const secondsRemaining = Math.max(
    0,
    Math.min(safeWindowSec, Math.ceil(remainingMs / 1000)),
  );
  const windowIndex = Math.floor(expiresAtMs / 1000 / safeWindowSec) - 1;
  const progressPercent = Math.round((secondsRemaining / safeWindowSec) * 100);

  return {
    windowIndex,
    secondsRemaining,
    progressPercent,
    remainingMs,
  };
}
