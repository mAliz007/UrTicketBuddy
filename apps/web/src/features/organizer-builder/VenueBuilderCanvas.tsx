import React, { useMemo, useState } from "react";
import { Stage, Layer, Shape, Rect, Text, Line, Circle } from "react-konva";
import type Konva from "konva";
import type { SeatNode } from "@urticketbuddy/contracts";
import type { BuilderDocument } from "./builderStore";

export interface VenueBuilderCanvasProps {
  doc: BuilderDocument;
  seats: SeatNode[];
  selectedSectionId: string | null;
  selectedSeatIds: Set<string>;
  onSelectSection: (sectionId: string) => void;
  onToggleSeat: (seatId: string) => void;
}

export function VenueBuilderCanvas({
  doc,
  seats,
  selectedSectionId,
  selectedSeatIds,
  onSelectSection,
  onToggleSeat,
}: VenueBuilderCanvasProps) {
  const [scale, setScale] = useState(0.85);
  const [position, setPosition] = useState({ x: 20, y: 20 });

  const tierColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const tier of doc.tiers) {
      map.set(tier.id, tier.color);
    }
    return map;
  }, [doc.tiers]);

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const factor = e.evt.deltaY < 0 ? 1.1 : 0.9;
    setScale((prev) =>
      Math.min(2.5, Math.max(0.25, Number((prev * factor).toFixed(2)))),
    );
  };

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const worldX = (pointer.x - position.x) / scale;
    const worldY = (pointer.y - position.y) / scale;

    // Hit-test nearest seat within radius 12
    for (const seat of seats) {
      const dx = seat.x - worldX;
      const dy = seat.y - worldY;
      if (dx * dx + dy * dy <= 144) {
        onSelectSection(seat.sectionId);
        onToggleSeat(seat.id);
        return;
      }
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-border bg-slate-950">
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2 rounded-lg bg-slate-900/90 px-3 py-1 text-xs text-slate-200">
        <span>Zoom: {Math.round(scale * 100)}%</span>
        <span>&middot;</span>
        <span>{seats.length} seats</span>
      </div>

      <Stage
        width={820}
        height={540}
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
          {/* Stage focal point */}
          <Rect
            x={doc.stage.x - 140}
            y={doc.stage.y - 24}
            width={280}
            height={48}
            cornerRadius={10}
            fill="#1e293b"
            stroke="#6366f1"
            strokeWidth={2}
          />
          <Text
            x={doc.stage.x - 140}
            y={doc.stage.y - 7}
            width={280}
            align="center"
            text="STAGE FOCAL POINT"
            fill="#e2e8f0"
            fontSize={12}
            fontStyle="bold"
          />

          {/* Table cluster outlines */}
          {doc.sections
            .filter((s) => s.type === "table")
            .map((tbl) => (
              <Circle
                key={tbl.id}
                x={tbl.center.x}
                y={tbl.center.y}
                radius={tbl.tableRadius}
                fill="#1e293b"
                stroke={selectedSectionId === tbl.id ? "#f59e0b" : "#475569"}
                strokeWidth={2}
              />
            ))}

          {/* Obstruction polygons (grey/disabled) */}
          {doc.obstructions.map((obs) => (
            <Line
              key={obs.id}
              points={obs.points.flatMap((p) => [p.x, p.y])}
              closed
              fill="rgba(148, 163, 184, 0.35)"
              stroke="#94a3b8"
              strokeWidth={1.5}
            />
          ))}

          {/* Single Konva Shape draws all seats in one canvas pass for 60 FPS at 5,000+ seats */}
          <Shape
            listening={false}
            sceneFunc={(ctx) => {
              for (const seat of seats) {
                const isSelected = selectedSeatIds.has(seat.id);
                const inSelectedSection = seat.sectionId === selectedSectionId;
                ctx.beginPath();
                ctx.arc(seat.x, seat.y, 7, 0, Math.PI * 2);
                if (seat.state === "DISABLED") {
                  ctx.fillStyle = "#94a3b8";
                } else {
                  ctx.fillStyle =
                    (seat.tierId && tierColors.get(seat.tierId)) || "#22c55e";
                }
                ctx.fill();
                if (isSelected || inSelectedSection) {
                  ctx.lineWidth = isSelected ? 2.5 : 1;
                  ctx.strokeStyle = isSelected ? "#f59e0b" : "#ffffff";
                  ctx.stroke();
                }
              }
            }}
          />
        </Layer>
      </Stage>
    </div>
  );
}

export default VenueBuilderCanvas;
