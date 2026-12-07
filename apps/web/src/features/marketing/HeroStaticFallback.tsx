import React from "react";
import { Badge } from "@/components/ui";

interface MiniSeat {
  cx: number;
  cy: number;
  fill: string;
  picked?: boolean;
}

const MINI_SEATS: MiniSeat[] = (() => {
  const out: MiniSeat[] = [];
  const palette = [
    "#1F9D55",
    "#1F9D55",
    "#1F9D55",
    "#F2B705",
    "#D7263D",
    "#D7263D",
  ];
  const rows = [
    { r: 54, count: 11 },
    { r: 74, count: 14 },
    { r: 94, count: 17 },
    { r: 114, count: 19 },
    { r: 134, count: 21 },
  ];
  rows.forEach((row, rIdx) => {
    for (let i = 0; i < row.count; i += 1) {
      const frac = i / (row.count - 1);
      const angle = (-58 + frac * 116) * (Math.PI / 180);
      const cx = 200 + row.r * Math.sin(angle);
      const cy = 22 + row.r * Math.cos(angle);
      const picked = rIdx === 2 && i === 8;
      const fill = picked
        ? "#F3EFE6"
        : (palette[(rIdx * 7 + i * 3) % palette.length] ?? "#1F9D55");
      out.push({ cx, cy, fill, picked });
    }
  });
  return out;
})();

export function HeroStaticFallback() {
  return (
    <div
      data-testid="hero-static-fallback"
      className="dot-grid-ink relative flex h-56 w-full flex-col items-center justify-between overflow-hidden rounded-sm bg-ink p-4 sm:h-60"
    >
      <svg
        viewBox="0 0 400 176"
        aria-label="Live curved arena seat map preview"
        className="h-36 w-full sm:h-40"
      >
        <rect x="135" y="6" width="130" height="18" rx="2" fill="#3A362E" />
        <text
          x="200"
          y="18"
          textAnchor="middle"
          fill="#B9B1A1"
          fontSize="9"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="2"
        >
          STAGE
        </text>
        {MINI_SEATS.map((seat, idx) => (
          <g key={idx}>
            <circle
              cx={seat.cx.toFixed(1)}
              cy={seat.cy.toFixed(1)}
              r={seat.picked ? 4.8 : 4.1}
              fill={seat.fill}
            />
            {seat.picked && (
              <circle
                cx={seat.cx.toFixed(1)}
                cy={seat.cy.toFixed(1)}
                r={8}
                fill="none"
                stroke="#F3EFE6"
                strokeWidth="1.5"
              />
            )}
          </g>
        ))}
      </svg>

      <div className="flex flex-wrap justify-center gap-2">
        <Badge
          variant="seat-available"
          className="border-ink-line bg-ink-soft text-paper"
        >
          Available
        </Badge>
        <Badge
          variant="seat-held"
          className="border-ink-line bg-ink-soft text-paper"
        >
          Held (10m)
        </Badge>
        <Badge
          variant="seat-sold"
          className="border-ink-line bg-ink-soft text-paper"
        >
          Sold
        </Badge>
      </div>
    </div>
  );
}
