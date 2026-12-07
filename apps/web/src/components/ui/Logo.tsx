import React from "react";
import { cn } from "@/lib/format";

/**
 * Ticket-stub brand mark: vermilion admit-one ticket with punched side notches
 * and a dashed tear line. Stroke inherits currentColor so it works on paper or ink.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 22"
      aria-hidden="true"
      className={cn("h-[22px] w-8 shrink-0", className)}
    >
      <path
        d="M2 1.5h28a.5.5 0 0 1 .5.5v5.6a3.4 3.4 0 0 0 0 6.8V20a.5.5 0 0 1-.5.5H2a.5.5 0 0 1-.5-.5v-5.6a3.4 3.4 0 0 0 0-6.8V2a.5.5 0 0 1 .5-.5Z"
        fill="#FF4F14"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M22.5 3.5v15"
        stroke="#17150F"
        strokeWidth="1.5"
        strokeDasharray="1.6 2"
        strokeLinecap="round"
      />
      <path
        d="M8 7.25h8M8 11h6M8 14.75h8"
        stroke="#17150F"
        strokeWidth="1.6"
        strokeLinecap="square"
      />
    </svg>
  );
}

export function Logo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="font-display text-[17px] font-extrabold leading-none tracking-[-0.035em] [font-stretch:118%]">
          UrTicket<span className="font-medium">Buddy</span>
        </span>
      )}
    </span>
  );
}
