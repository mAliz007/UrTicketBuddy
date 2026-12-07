export interface QrWindowState {
  windowIndex: number;
  secondsRemaining: number;
  progressPercent: number;
}

/**
 * Aligns client QR refresh to the server 30-second HMAC window:
 * window = floor(unixSeconds / windowSeconds).
 */
export function computeQrWindow(
  nowMs = Date.now(),
  windowSeconds = 30,
): QrWindowState {
  const unixSec = Math.floor(nowMs / 1000);
  const windowIndex = Math.floor(unixSec / windowSeconds);
  const elapsedInWindow = unixSec % windowSeconds;
  const secondsRemaining = windowSeconds - elapsedInWindow;
  const progressPercent = Math.round((secondsRemaining / windowSeconds) * 100);
  return { windowIndex, secondsRemaining, progressPercent };
}
