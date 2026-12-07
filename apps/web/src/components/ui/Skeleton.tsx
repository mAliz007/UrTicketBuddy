import React from "react";
import { cn } from "@/lib/format";

export interface SkeletonProps {
  className?: string;
  label?: string;
}

export function Skeleton({
  className,
  label = "Loading content",
}: SkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn(
        "animate-pulse rounded-sm bg-content/[0.08]",
        className ?? "h-4 w-full",
      )}
    />
  );
}
