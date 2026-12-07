import React from "react";
import { cn } from "@/lib/format";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  role?: "group" | "tablist";
  className?: string;
}

/**
 * Squared segmented control replacing pill-shaped tabs and filter chips.
 */
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  role = "group",
  className,
}: SegmentedControlProps<T>) {
  const isTablist = role === "tablist";

  return (
    <div
      role={role}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md border border-border bg-surface-elevated p-0.5",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role={isTablist ? "tab" : undefined}
            aria-selected={isTablist ? active : undefined}
            aria-pressed={!isTablist ? active : undefined}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              "focus-ring h-[30px] whitespace-nowrap rounded-sm px-3 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-45",
              active
                ? "bg-content text-surface"
                : "text-content-muted hover:text-content",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
