import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "./Button";

const COOKIE_ACK_KEY = "utb_cookie_notice_v1";

function hasAcknowledgedCookies(): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    return window.localStorage.getItem(COOKIE_ACK_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Non-intrusive Box Office cookie disclosure bar.
 * Uses <aside> (never role="alert" / "status" / "dialog") so page alerts stay isolated.
 */
export function CookieBanner() {
  const [dismissed, setDismissed] = useState<boolean>(() =>
    hasAcknowledgedCookies(),
  );

  if (dismissed) return null;

  const handleAcknowledge = () => {
    try {
      window.localStorage?.setItem(COOKIE_ACK_KEY, "1");
    } catch {
      // Ignore storage quota / privacy mode restrictions
    }
    setDismissed(true);
  };

  return (
    <aside
      aria-label="Cookie notice"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-md border border-l-4 border-ink-line border-l-accent-fill bg-ink p-4 text-paper shadow-xl sm:left-6 sm:right-auto"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-paper-dim">
          <strong className="font-mono uppercase tracking-label text-paper">
            Essential Cookies Only:
          </strong>{" "}
          We use a strictly necessary <code>httpOnly</code> cookie to keep your
          sign-in session secure during 10-minute seat holds — no ad trackers.{" "}
          <Link
            to="/privacy"
            className="link-draw font-semibold text-brand-400"
          >
            Privacy Policy
          </Link>
        </p>
        <Button
          size="sm"
          onClick={handleAcknowledge}
          aria-label="Acknowledge cookie notice"
          className="shrink-0"
        >
          Got it
        </Button>
      </div>
    </aside>
  );
}
