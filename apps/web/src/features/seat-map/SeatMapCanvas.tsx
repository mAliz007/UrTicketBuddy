import React, { useMemo, useState } from "react";
import { Stage, Layer, Shape, Rect, Text } from "react-konva";
import type Konva from "konva";
import { SeatState, type SeatNode } from "@urticketbuddy/contracts";

export interface SeatMapCanvasProps {
  seats: SeatNode[];
  statuses: Record<string, SeatState>;
  myHeldSeatIds: string[];
  onSeatClick: (seat: SeatNode) => void;
}

interface SectionAggregate {
  sectionId: string;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  available: number;
  total: number;
}

const SEAT_FILL: Record<SeatState, string> = {
  [SeatState.AVAILABLE]: "#22c55e",
  [SeatState.HELD]: "#f59e0b",
  [SeatState.SOLD]: "#ef4444",
  [SeatState.DISABLED]: "#94a3b8",
};

export function SeatMapCanvas({
  seats,
  statuses,
  myHeldSeatIds,
  onSeatClick,
}: SeatMapCanvasProps) {
  const [scale, setScale] = useState(0.85);
  const [position, setPosition] = useState({ x: 24, y: 24 });
  const myHeldSet = useMemo(() => new Set(myHeldSeatIds), [myHeldSeatIds]);

  const sectionAggregates = useMemo<SectionAggregate[]>(() => {
    const map = new Map<string, SectionAggregate>();
    for (const seat of seats) {
      const st =
        seat.state === "DISABLED"
          ? SeatState.DISABLED
          : (statuses[seat.id] ?? SeatState.AVAILABLE);
      const existing = map.get(seat.sectionId);
      if (!existing) {
        map.set(seat.sectionId, {
          sectionId: seat.sectionId,
          minX: seat.x,
          minY: seat.y,
          maxX: seat.x,
          maxY: seat.y,
          available: st === SeatState.AVAILABLE ? 1 : 0,
          total: 1,
        });
      } else {
        existing.minX = Math.min(existing.minX, seat.x);
        existing.minY = Math.min(existing.minY, seat.y);
        existing.maxX = Math.max(existing.maxX, seat.x);
        existing.maxY = Math.max(existing.maxY, seat.y);
        existing.total += 1;
        if (st === SeatState.AVAILABLE) existing.available += 1;
      }
    }
    return Array.from(map.values());
  }, [seats, statuses]);

  const showDetailedSeats = scale >= 0.6;

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const factor = e.evt.deltaY < 0 ? 1.12 : 0.88;
    setScale((prev) =>
      Math.min(2.5, Math.max(0.3, Number((prev * factor).toFixed(2)))),
    );
  };

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (!showDetailedSeats) return;
    const stage = e.target.getStage();
    const pointer = stage?.getPointerPosition();
    if (!pointer) return;
    const worldX = (pointer.x - position.x) / scale;
    const worldY = (pointer.y - position.y) / scale;
    for (const seat of seats) {
      const dx = seat.x - worldX;
      const dy = seat.y - worldY;
      if (dx * dx + dy * dy <= 144) {
        onSeatClick(seat);
        return;
      }
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-slate-950">
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded-lg bg-slate-900/90 px-3 py-1 text-xs text-slate-200">
        <button
          type="button"
          onClick={() =>
            setScale((s) => Math.max(0.3, Number((s - 0.15).toFixed(2))))
          }
          className="rounded px-1.5 hover:bg-slate-800"
          aria-label="Zoom out"
        >
          -
        </button>
        <span>{Math.round(scale * 100)}%</span>
        <button
          type="button"
          onClick={() =>
            setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))
          }
          className="rounded px-1.5 hover:bg-slate-800"
          aria-label="Zoom in"
        >
          +
        </button>
      </div>

      <Stage
        width={780}
        height={480}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable
        onWheel={handleWheel}
        onClick={handleStageClick}
        onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
      >
        <Layer>
          <Rect
            x={220}
            y={20}
            width={300}
            height={40}
            cornerRadius={8}
            fill="#1e293b"
            stroke="#6366f1"
            strokeWidth={2}
          />
          <Text
            x={220}
            y={33}
            width={300}
            align="center"
            text="STAGE"
            fill="#e2e8f0"
            fontSize={12}
            fontStyle="bold"
          />

          {!showDetailedSeats ? (
            sectionAggregates.map((agg) => (
              <React.Fragment key={agg.sectionId}>
                <Rect
                  x={agg.minX - 18}
                  y={agg.minY - 18}
                  width={Math.max(120, agg.maxX - agg.minX + 36)}
                  height={Math.max(60, agg.maxY - agg.minY + 36)}
                  cornerRadius={12}
                  fill="rgba(34, 197, 94, 0.18)"
                  stroke="#22c55e"
                  strokeWidth={2}
                  onClick={() => setScale(0.85)}
                />
                <Text
                  x={agg.minX - 10}
                  y={agg.minY}
                  text={`${agg.sectionId}: ${agg.available} left`}
                  fill="#f8fafc"
                  fontSize={16}
                  fontStyle="bold"
                />
              </React.Fragment>
            ))
          ) : (
            <Shape
              listening={false}
              sceneFunc={(ctx) => {
                for (const seat of seats) {
                  const st =
                    seat.state === "DISABLED"
                      ? SeatState.DISABLED
                      : (statuses[seat.id] ?? SeatState.AVAILABLE);
                  ctx.beginPath();
                  ctx.arc(seat.x, seat.y, 8, 0, Math.PI * 2);
                  ctx.fillStyle = SEAT_FILL[st];
                  ctx.fill();
                  if (myHeldSet.has(seat.id)) {
                    ctx.lineWidth = 2.5;
                    ctx.strokeStyle = "#ffffff";
                    ctx.stroke();
                  }
                }
              }}
            />
          )}
        </Layer>
      </Stage>
    </div>
  );
}

export default SeatMapCanvas;
