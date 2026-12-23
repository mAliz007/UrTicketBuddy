import React, { useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Shape, Rect, Text } from "react-konva";
import type Konva from "konva";
import { SeatState, type SeatNode } from "@urticketbuddy/contracts";
import { useUiStore } from "@/stores/uiStore";

export interface SeatStageBlock {
  id?: string;
  label?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface SeatMapCanvasProps {
  seats: SeatNode[];
  statuses: Record<string, SeatState>;
  myHeldSeatIds: string[];
  stage?: SeatStageBlock;
  stages?: SeatStageBlock[];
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

const SEAT_FILL_LIGHT: Record<SeatState, string> = {
  [SeatState.AVAILABLE]: "#1F9D55",
  [SeatState.HELD]: "#F2B705",
  [SeatState.SOLD]: "#D7263D",
  [SeatState.DISABLED]: "#A8A194",
};

const SEAT_FILL_DARK: Record<SeatState, string> = {
  [SeatState.AVAILABLE]: "#1F9D55",
  [SeatState.HELD]: "#F2B705",
  [SeatState.SOLD]: "#D7263D",
  [SeatState.DISABLED]: "#4A463E",
};

export function SeatMapCanvas({
  seats,
  statuses,
  myHeldSeatIds,
  stage,
  stages,
  onSeatClick,
}: SeatMapCanvasProps) {
  const theme = useUiStore((s) => s.theme);
  const isDark = theme === "dark";
  const pickInk = isDark ? "#F1ECE1" : "#17150F";
  const seatFill = isDark ? SEAT_FILL_DARK : SEAT_FILL_LIGHT;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(780);
  const [scale, setScale] = useState(0.85);
  const [position, setPosition] = useState({ x: 24, y: 24 });
  const myHeldSet = useMemo(() => new Set(myHeldSeatIds), [myHeldSeatIds]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateWidth = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 0) setStageWidth(w);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
    const stageRef = e.target.getStage();
    const pointer = stageRef?.getPointerPosition();
    const factor = e.evt.deltaY < 0 ? 1.12 : 0.88;
    const nextScale = Math.min(
      2.5,
      Math.max(0.3, Number((scale * factor).toFixed(2))),
    );
    if (pointer) {
      const pointTo = {
        x: (pointer.x - position.x) / scale,
        y: (pointer.y - position.y) / scale,
      };
      setPosition({
        x: pointer.x - pointTo.x * nextScale,
        y: pointer.y - pointTo.y * nextScale,
      });
    }
    setScale(nextScale);
  };

  const handleStageSelect = (
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    if (!showDetailedSeats) return;
    const stageRef = e.target.getStage();
    const pointer = stageRef?.getPointerPosition();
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

  const resolvedStages: SeatStageBlock[] = Array.isArray(stages)
    ? stages
    : stage
      ? [stage]
      : [{ label: "STAGE", x: 370, y: 39, width: 300, height: 38 }];

  return (
    <div
      ref={containerRef}
      className="dot-grid relative w-full overflow-hidden rounded-md border border-border bg-surface-elevated"
    >
      <div className="absolute bottom-3 right-3 z-10 flex items-center overflow-hidden rounded border border-border bg-surface-elevated font-mono text-xs text-content shadow-sm">
        <button
          type="button"
          onClick={() =>
            setScale((s) => Math.max(0.3, Number((s - 0.15).toFixed(2))))
          }
          className="focus-ring h-8 w-8 hover:bg-content/[0.08]"
          aria-label="Zoom out"
        >
          &minus;
        </button>
        <button
          type="button"
          onClick={() => {
            setScale(0.85);
            setPosition({ x: 24, y: 24 });
          }}
          className="focus-ring h-8 border-x border-border px-2.5 tabular hover:bg-content/[0.08]"
          aria-label="Reset zoom"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() =>
            setScale((s) => Math.min(2.5, Number((s + 0.15).toFixed(2))))
          }
          className="focus-ring h-8 w-8 hover:bg-content/[0.08]"
          aria-label="Zoom in"
        >
          +
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden font-mono text-[11px] text-content-muted sm:block">
        Scroll to zoom · drag to pan
      </div>

      <Stage
        width={stageWidth}
        height={480}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable
        onWheel={handleWheel}
        onClick={handleStageSelect}
        onTap={handleStageSelect}
        onDragEnd={(e) => setPosition({ x: e.target.x(), y: e.target.y() })}
      >
        <Layer>
          {resolvedStages.map((st, idx) => {
            const w = st.width ?? 300;
            const h = st.height ?? 38;
            const rectX = st.x - w / 2;
            const rectY = st.y - h / 2;
            return (
              <React.Fragment key={st.id ?? `stage-${idx}`}>
                <Rect
                  x={rectX}
                  y={rectY}
                  width={w}
                  height={h}
                  cornerRadius={2}
                  fill="#17150F"
                  stroke="#3A362E"
                  strokeWidth={1.5}
                />
                <Text
                  x={rectX}
                  y={rectY + Math.max(8, h / 2 - 6)}
                  width={w}
                  align="center"
                  text={st.label ?? "STAGE"}
                  fill="#F3EFE6"
                  fontSize={12}
                  fontFamily="JetBrains Mono, monospace"
                  fontStyle="bold"
                  letterSpacing={4}
                />
              </React.Fragment>
            );
          })}

          {!showDetailedSeats ? (
            sectionAggregates.map((agg) => (
              <React.Fragment key={agg.sectionId}>
                <Rect
                  x={agg.minX - 18}
                  y={agg.minY - 18}
                  width={Math.max(120, agg.maxX - agg.minX + 36)}
                  height={Math.max(60, agg.maxY - agg.minY + 36)}
                  cornerRadius={3}
                  fill="rgba(31, 157, 85, 0.12)"
                  stroke="#1F9D55"
                  strokeWidth={1.5}
                  onClick={() => setScale(0.85)}
                  onTap={() => setScale(0.85)}
                />
                <Text
                  x={agg.minX - 10}
                  y={agg.minY}
                  text={`${agg.sectionId}: ${agg.available} free`}
                  fill={pickInk}
                  fontSize={15}
                  fontFamily="JetBrains Mono, monospace"
                  fontStyle="bold"
                />
              </React.Fragment>
            ))
          ) : (
            <Shape
              listening={false}
              sceneFunc={(ctx) => {
                for (const seat of seats) {
                  const isMine = myHeldSet.has(seat.id);
                  const st =
                    seat.state === "DISABLED"
                      ? SeatState.DISABLED
                      : (statuses[seat.id] ?? SeatState.AVAILABLE);
                  ctx.beginPath();
                  ctx.arc(seat.x, seat.y, 7.5, 0, Math.PI * 2);
                  ctx.fillStyle = isMine ? pickInk : seatFill[st];
                  ctx.fill();

                  if (isMine) {
                    ctx.beginPath();
                    ctx.arc(seat.x, seat.y, 11, 0, Math.PI * 2);
                    ctx.lineWidth = 1.8;
                    ctx.strokeStyle = pickInk;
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
