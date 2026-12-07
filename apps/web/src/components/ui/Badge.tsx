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

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-muted text-content-muted border-border",
  brand: "bg-brand-500/15 text-brand-500 border-brand-500/30",
  success: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  warning: "bg-amber-500/15 text-amber-500 border-amber-500/30",
  danger: "bg-red-500/15 text-red-500 border-red-500/30",
  "seat-available":
    "bg-seat-available/20 text-seat-available border-seat-available/40",
  "seat-held": "bg-seat-held/20 text-seat-held border-seat-held/40",
  "seat-sold": "bg-seat-sold/20 text-seat-sold border-seat-sold/40",
  "seat-disabled":
    "bg-seat-disabled/20 text-seat-disabled border-seat-disabled/40",
};

export function Badge({
  variant = "neutral",
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        VARIANT_CLASSES[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
