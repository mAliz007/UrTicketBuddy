import React from "react";
import { cn } from "@/lib/format";

export type BadgeVariant =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "seat-available"
  | "seat-held"
  | "seat-sold"
  | "seat-disabled";

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

/** Squared 2px mono stamp tags. Seat variants pair neutral stock with an 8px colour chip. */
const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-border bg-surface-muted/60 text-content-muted",
  brand: "border-ink bg-accent-fill text-accent-ink dark:border-accent-fill",
  success:
    "border-emerald-500/45 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  warning:
    "border-amber-500/55 bg-amber-500/10 text-amber-600 dark:text-amber-400",
  danger: "border-red-500/45 bg-red-500/10 text-red-600 dark:text-red-400",
  "seat-available": "border-border bg-surface-elevated text-content",
  "seat-held": "border-border bg-surface-elevated text-content",
  "seat-sold": "border-border bg-surface-elevated text-content",
  "seat-disabled": "border-border bg-surface-elevated text-content-muted",
};

const SEAT_CHIP: Partial<Record<BadgeVariant, string>> = {
  "seat-available": "bg-seat-available",
  "seat-held": "bg-seat-held",
  "seat-sold": "bg-seat-sold",
  "seat-disabled": "bg-seat-disabled",
};

export function Badge({
  variant = "neutral",
  children,
  className,
}: BadgeProps) {
  const chip = SEAT_CHIP[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase leading-4 tracking-[0.06em]",
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {chip && (
        <span
          aria-hidden="true"
          className={cn("h-2 w-2 shrink-0 rounded-full", chip)}
        />
      )}
      {children}
    </span>
  );
}
