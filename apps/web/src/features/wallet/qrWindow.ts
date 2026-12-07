export interface QrWindowState {
  windowIndex: number;
  secondsRemaining: number;
  progressPercent: number;
}

/**
 * Aligns client QR refresh countdown to the server 30-second TOTP/HMAC window:
 * window = floor(unixSeconds / windowSeconds).
 */
export function computeQrWindow(
  nowMs = Date.now(),
  windowSeconds = 30,
): QrWindowState {
  const unixSeconds = Math.floor(nowMs / 1000);
  const windowIndex = Math.floor(unixSeconds / windowSeconds);
  const elapsed = unixSeconds % windowSeconds;
  const secondsRemaining = windowSeconds - elapsed;
  const progressPercent = Math.round((secondsRemaining / windowSeconds) * 100);
  return {
    windowIndex,
    secondsRemaining,
    progressPercent,
  };
}
