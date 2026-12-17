import React, { useEffect, useState } from "react";
import { cn } from "@/lib/format";

export type PosterTheme = "synth" | "tech" | "gala" | "sports" | "comedy";

export interface EventPosterProps {
  title: string;
  category?: string;
  subtitle?: string;
  badgeText?: string;
  seed?: string;
  imageUrl?: string | null;
  compact?: boolean;
  sheen?: boolean;
  className?: string;
}

const POSTER_THEMES: PosterTheme[] = [
  "synth",
  "tech",
  "gala",
  "sports",
  "comedy",
];

function resolvePosterTheme(category?: string, seed?: string): PosterTheme {
  const cat = (category ?? "").toLowerCase();
  if (
    cat.includes("music") ||
    cat.includes("concert") ||
    cat.includes("fest")
  ) {
    return "synth";
  }
  if (cat.includes("conf") || cat.includes("tech") || cat.includes("talk")) {
    return "tech";
  }
  if (
    cat.includes("theater") ||
    cat.includes("theatre") ||
    cat.includes("symph") ||
    cat.includes("art")
  ) {
    return "gala";
  }
  if (
    cat.includes("sport") ||
    cat.includes("cricket") ||
    cat.includes("match")
  ) {
    return "sports";
  }
  if (cat.includes("comedy") || cat.includes("stand")) {
    return "comedy";
  }
  const source = seed || category || "default";
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) | 0;
  }
  return POSTER_THEMES[Math.abs(hash) % POSTER_THEMES.length] ?? "synth";
}

function getShortPosterLines(title: string): [string, string] {
  const words = title
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return ["LIVE", "EVENT"];
  if (words.length === 1) {
    const w = words[0]!.toUpperCase();
    return [w.slice(0, 8), w.slice(8, 16) || "LIVE"];
  }
  return [
    words[0]!.slice(0, 9).toUpperCase(),
    words[1]!.slice(0, 9).toUpperCase(),
  ];
}

const THEME_SURFACE: Record<PosterTheme, { bg: string; text: string }> = {
  synth: { bg: "bg-ink", text: "text-paper" },
  tech: { bg: "bg-[#2340D8]", text: "text-paper" },
  gala: { bg: "bg-[#EFC3CF]", text: "text-ink" },
  sports: { bg: "bg-[#0E4D33]", text: "text-paper" },
  comedy: { bg: "bg-[#F2B705]", text: "text-ink" },
};

/**
 * Deterministic typographic gig-flyer artwork for events (zero stock photos).
 */
export function EventPoster({
  title,
  category,
  subtitle,
  badgeText,
  seed,
  imageUrl,
  compact = false,
  sheen = false,
  className,
}: EventPosterProps) {
  const [imgBroken, setImgBroken] = useState(false);
  useEffect(() => {
    setImgBroken(false);
  }, [imageUrl]);

  const showPhoto = Boolean(imageUrl && !imgBroken);
  const theme = resolvePosterTheme(category, seed ?? title);
  const surface = THEME_SURFACE[theme];
  const [line1, line2] = getShortPosterLines(title);

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden select-none",
        surface.bg,
        surface.text,
        compact ? "h-16 w-16 rounded-sm" : "h-52 w-full p-5",
        className,
      )}
    >
      {showPhoto && (
        <>
          <img
            src={imageUrl!}
            alt={title}
            loading="lazy"
            onError={() => setImgBroken(true)}
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          {!compact && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/25 to-black/20"
            />
          )}
        </>
      )}

      {/* Pure CSS geometric print pattern per category (fallback when no uploaded image) */}
      {!showPhoto && theme === "synth" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-1/4 -top-1/3 -z-10 aspect-square w-[140%] opacity-90"
          style={{
            background:
              "repeating-radial-gradient(circle at 70% 70%, #FF4F14 0 3px, transparent 3px 16px)",
          }}
        />
      )}
      {!showPhoto && theme === "tech" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "repeating-linear-gradient(0deg, rgba(243,239,230,.18) 0 1px, transparent 1px 22px), repeating-linear-gradient(90deg, rgba(243,239,230,.18) 0 1px, transparent 1px 22px)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[8%] top-[14%] -z-10 aspect-square w-[42%] rounded-full bg-paper mix-blend-difference"
          />
        </>
      )}
      {!showPhoto && theme === "gala" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-35"
          style={{
            background:
              "repeating-linear-gradient(90deg, #17150F 0 1px, transparent 1px 13px)",
            WebkitMaskImage:
              "linear-gradient(180deg, #000 10%, transparent 85%)",
            maskImage: "linear-gradient(180deg, #000 10%, transparent 85%)",
          }}
        />
      )}
      {!showPhoto && theme === "sports" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10"
            style={{
              background:
                "repeating-linear-gradient(90deg, rgba(243,239,230,.07) 0 24px, transparent 24px 48px)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -z-10 aspect-square w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper/50"
          />
        </>
      )}
      {!showPhoto && theme === "comedy" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle, #17150F 2.2px, transparent 2.6px)",
            backgroundSize: "14px 14px",
          }}
        />
      )}

      {sheen && <div aria-hidden="true" className="qr-sweep" />}

      {!compact && (
        <>
          <div className="flex items-start justify-between gap-2">
            {category && (
              <span className="inline-flex items-center rounded-sm bg-ink/85 px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-paper">
                {category}
              </span>
            )}
            {badgeText && (
              <span className="inline-flex items-center rounded-sm border border-ink bg-accent-fill px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-accent-ink">
                {badgeText}
              </span>
            )}
          </div>

          {!showPhoto && (
            <p
              aria-hidden="true"
              className={cn(
                "display-xl absolute bottom-4 left-5 text-[38px] leading-[0.86] sm:text-[42px]",
                theme === "gala" && "italic",
              )}
            >
              {line1}
              <br />
              {line2}
            </p>
          )}

          {subtitle && (
            <p
              aria-hidden="true"
              className="absolute bottom-4 right-5 font-mono text-[11px] uppercase tracking-[0.12em] opacity-80"
            >
              {subtitle}
            </p>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Helper for ticket stub date columns: splits a UTC ISO string into local MON / DD / WKD.
 */
export function formatDateStamp(
  utcInput: string | Date,
  locale = "en-US",
): { month: string; day: string; weekday: string; time: string } {
  const date = typeof utcInput === "string" ? new Date(utcInput) : utcInput;
  if (Number.isNaN(date.getTime())) {
    return { month: "TBA", day: "--", weekday: "---", time: "--:--" };
  }
  const month = new Intl.DateTimeFormat(locale, { month: "short" })
    .format(date)
    .toUpperCase();
  const day = new Intl.DateTimeFormat(locale, { day: "2-digit" }).format(date);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" })
    .format(date)
    .toUpperCase();
  const time = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return { month, day, weekday, time };
}
