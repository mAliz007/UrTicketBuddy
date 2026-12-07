import React from "react";
import { Badge } from "@/components/ui";

export function HeroStaticFallback() {
  return (
    <div
      data-testid="hero-static-fallback"
      className="relative flex h-72 w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-brand-950 via-slate-900 to-slate-950 p-6 text-center sm:h-80"
    >
      <div
        aria-hidden="true"
        className="mb-4 h-16 w-48 rounded-t-full border-2 border-brand-400/50 bg-brand-500/20 shadow-[0_0_40px_rgba(99,102,241,0.35)]"
      />
      <p className="text-xs font-semibold uppercase tracking-widest text-brand-300">
        Live Interactive Arena
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Badge variant="seat-available">Available</Badge>
        <Badge variant="seat-held">Held (10m)</Badge>
        <Badge variant="seat-sold">Sold</Badge>
      </div>
    </div>
  );
}
