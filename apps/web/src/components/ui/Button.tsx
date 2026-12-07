import React from "react";
import { cn } from "@/lib/format";
import { Spinner } from "./Spinner";

export type ButtonVariant =
  "primary" | "ink" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

/**
 * Box Office buttons: crisp 3px corners (never pill-shaped), 1px solid borders,
 * and a tactile 2px ink press lip on primary CTAs instead of soft glow shadows.
 * Primary pairs vermilion (#FF4F14) with ink text (#17150F) for 6.4:1 AA contrast.
 */
const BASE =
  "focus-ring relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded border font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,transform,box-shadow] duration-150 disabled:pointer-events-none disabled:opacity-45";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border-ink bg-accent-fill text-accent-ink shadow-lip hover:bg-brand-400 active:translate-y-[2px] active:shadow-none dark:border-accent-fill dark:shadow-lip-dark",
  ink: "border-content bg-content text-surface hover:opacity-90 active:translate-y-px",
  secondary:
    "border-content bg-transparent text-content hover:bg-content hover:text-surface active:translate-y-px",
  ghost:
    "border-transparent bg-transparent text-content hover:bg-content/[0.08] active:translate-y-px",
  danger:
    "border-red-700 bg-red-600 text-white hover:bg-red-700 active:translate-y-px",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-5 text-[15px]",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
): string {
  return cn(BASE, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      className,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || loading);
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={buttonClasses(variant, size, className)}
        {...props}
      >
        {loading && <Spinner size="sm" label="Submitting" />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
