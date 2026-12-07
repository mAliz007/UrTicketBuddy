import React, { useMemo, useState } from "react";
import { Stage, Layer, Shape, Rect, Text, Line, Circle } from "react-konva";
import type Konva from "konva";
import type { SeatNode } from "@urticketbuddy/contracts";
import { useUiStore } from "@/stores/uiStore";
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
  const theme = useUiStore((s) => s.theme);
  const isDark = theme === "dark";
  const sectionStroke = isDark ? "#F1ECE1" : "#17150F";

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
    <div className="dot-grid relative overflow-hidden rounded-md border border-border-strong bg-surface">
      <div className="flex h-7 items-center justify-between border-b border-border bg-surface-elevated px-3 font-mono text-[11px]">
        <span className="text-content-muted">
          Editing:{" "}
          <strong className="text-accent">{selectedSectionId ?? "NONE"}</strong>
        </span>
        <span className="text-content-muted tabular">
          Zoom {Math.round(scale * 100)}% ·{" "}
          <strong className="text-content">{seats.length}</strong> seats
        </span>
      </div>

      <div className="absolute bottom-3 left-3 z-10 flex items-center overflow-hidden rounded border border-border bg-surface-elevated font-mono text-xs text-content shadow-sm">
        <button
          type="button"
          onClick={() =>
            setScale((s) => Math.max(0.25, Number((s - 0.15).toFixed(2))))
          }
          className="focus-ring h-8 w-8 hover:bg-content/[0.08]"
          aria-label="Zoom out"
        >
          &minus;
        </button>
        <span className="border-x border-border px-2.5 leading-8 tabular">
          {Math.round(scale * 100)}%
        </span>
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
          {/* Stage focal block */}
          <Rect
            x={doc.stage.x - 140}
            y={doc.stage.y - 22}
            width={280}
            height={44}
            cornerRadius={2}
            fill="#17150F"
            stroke="#FF4F14"
            strokeWidth={1.5}
          />
          <Text
            x={doc.stage.x - 140}
            y={doc.stage.y - 6}
            width={280}
            align="center"
            text="STAGE FOCAL POINT"
            fill="#F3EFE6"
            fontSize={12}
            fontFamily="JetBrains Mono, monospace"
            fontStyle="bold"
            letterSpacing={2}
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
                fill="#24211B"
                stroke={selectedSectionId === tbl.id ? "#FF4F14" : "#6A6458"}
                strokeWidth={2}
              />
            ))}

          {/* Obstruction polygons */}
          {doc.obstructions.map((obs) => (
            <Line
              key={obs.id}
              points={obs.points.flatMap((p) => [p.x, p.y])}
              closed
              fill="rgba(168, 161, 148, 0.3)"
              stroke="#6A6458"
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
                  ctx.fillStyle = "#A8A194";
                } else {
                  ctx.fillStyle =
                    (seat.tierId && tierColors.get(seat.tierId)) || "#B88900";
                }
                ctx.fill();
                if (isSelected || inSelectedSection) {
                  ctx.lineWidth = isSelected ? 2.5 : 1.2;
                  ctx.strokeStyle = isSelected ? "#FF4F14" : sectionStroke;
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
