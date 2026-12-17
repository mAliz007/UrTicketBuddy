import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Shape,
  Rect,
  Text,
  Line,
  Circle,
  Group,
} from "react-konva";
import type Konva from "konva";
import type { Point, SeatNode } from "@urticketbuddy/contracts";
import { useUiStore } from "@/stores/uiStore";
import type { BuilderDocument } from "./builderStore";

export interface VenueBuilderCanvasProps {
  doc: BuilderDocument;
  seats: SeatNode[];
  selectedStageId?: string | null;
  selectedSectionId: string | null;
  selectedSeatIds: Set<string>;
  onSelectStage?: (stageId: string) => void;
  onSelectSection: (sectionId: string) => void;
  onToggleSeat: (seatId: string) => void;
  onMoveStage?: (stageId: string, pos: Point) => void;
  onMoveSection?: (sectionId: string, pos: Point) => void;
  onMoveSeat?: (seatId: string, pos: Point) => void;
  onMoveObstruction?: (obsId: string, dx: number, dy: number) => void;
}

export function VenueBuilderCanvas({
  doc,
  seats,
  selectedStageId,
  selectedSectionId,
  selectedSeatIds,
  onSelectStage,
  onSelectSection,
  onToggleSeat,
  onMoveStage,
  onMoveSection,
  onMoveSeat,
  onMoveObstruction,
}: VenueBuilderCanvasProps) {
  const theme = useUiStore((s) => s.theme);
  const isDark = theme === "dark";
  const sectionStroke = isDark ? "#F1ECE1" : "#17150F";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(820);
  const [scale, setScale] = useState(0.85);
  const [position, setPosition] = useState({ x: 20, y: 20 });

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

  const tierColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const tier of doc.tiers) {
      map.set(tier.id, tier.color);
    }
    return map;
  }, [doc.tiers]);

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stageRef = e.target.getStage();
    const pointer = stageRef?.getPointerPosition();
    const factor = e.evt.deltaY < 0 ? 1.1 : 0.9;
    const nextScale = Math.min(
      2.5,
      Math.max(0.25, Number((scale * factor).toFixed(2))),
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

  const selectedSeatsList = useMemo(() => {
    if (selectedSeatIds.size === 0 || selectedSeatIds.size > 50) return [];
    return seats.filter((s) => selectedSeatIds.has(s.id));
  }, [seats, selectedSeatIds]);

  const handleStageSelect = (
    e: Konva.KonvaEventObject<MouseEvent | TouchEvent>,
  ) => {
    const stage = e.target.getStage();
    if (!stage || e.target !== stage) return;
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
    <div
      ref={containerRef}
      className="dot-grid relative w-full overflow-hidden rounded-md border border-border-strong bg-surface"
    >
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
        width={stageWidth}
        height={540}
        scaleX={scale}
        scaleY={scale}
        x={position.x}
        y={position.y}
        draggable
        onWheel={handleWheel}
        onClick={handleStageSelect}
        onTap={handleStageSelect}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setPosition({ x: e.target.x(), y: e.target.y() });
          }
        }}
      >
        <Layer>
          {/* Draggable & Resizable Stage focal blocks */}
          {doc.stages.map((st) => {
            const isStageSelected = selectedStageId === st.id;
            const halfW = st.width / 2;
            const halfH = st.height / 2;
            return (
              <Group
                key={st.id}
                x={st.x}
                y={st.y}
                draggable={Boolean(onMoveStage)}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectStage?.(st.id);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  onSelectStage?.(st.id);
                }}
                onDragStart={() => onSelectStage?.(st.id)}
                onDragEnd={(e) => {
                  e.cancelBubble = true;
                  onMoveStage?.(st.id, {
                    x: Math.round(e.target.x()),
                    y: Math.round(e.target.y()),
                  });
                }}
              >
                <Rect
                  x={-halfW}
                  y={-halfH}
                  width={st.width}
                  height={st.height}
                  cornerRadius={2}
                  fill="#17150F"
                  stroke={isStageSelected ? "#FF4F14" : "#6A6458"}
                  strokeWidth={isStageSelected ? 2.5 : 1.5}
                />
                <Text
                  x={-halfW}
                  y={-6}
                  width={st.width}
                  align="center"
                  text={st.label || "STAGE"}
                  fill="#F3EFE6"
                  fontSize={12}
                  fontFamily="JetBrains Mono, monospace"
                  fontStyle="bold"
                  letterSpacing={2}
                />
              </Group>
            );
          })}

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

          {/* Draggable Obstruction polygons */}
          {doc.obstructions.map((obs) => (
            <Line
              key={obs.id}
              points={obs.points.flatMap((p) => [p.x, p.y])}
              closed
              fill="rgba(168, 161, 148, 0.3)"
              stroke="#6A6458"
              strokeWidth={1.5}
              draggable={Boolean(onMoveObstruction)}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                const dx = Math.round(e.target.x());
                const dy = Math.round(e.target.y());
                e.target.position({ x: 0, y: 0 });
                if (dx !== 0 || dy !== 0) {
                  onMoveObstruction?.(obs.id, dx, dy);
                }
              }}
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

          {/* Draggable Section Anchor Handles */}
          {doc.sections.map((section) => {
            const baseAnchor =
              section.type === "grid" ? section.origin : section.center;
            let handlePos: Point;
            if (section.type === "grid") {
              handlePos = { x: baseAnchor.x, y: baseAnchor.y - 26 };
            } else if (section.type === "table") {
              handlePos = {
                x: baseAnchor.x,
                y: baseAnchor.y - section.tableRadius - 24,
              };
            } else {
              const midRad =
                (((section.thetaStart + section.thetaEnd) / 2) * Math.PI) / 180;
              const rHandle = Math.max(24, section.rInner - 26);
              handlePos = {
                x: Math.round(baseAnchor.x + Math.cos(midRad) * rHandle),
                y: Math.round(baseAnchor.y + Math.sin(midRad) * rHandle),
              };
            }
            const isActive = section.id === selectedSectionId;
            const label = section.name ?? section.id;
            return (
              <Group
                key={`handle-${section.id}`}
                x={handlePos.x}
                y={handlePos.y}
                draggable={Boolean(onMoveSection)}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectSection(section.id);
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  onSelectSection(section.id);
                }}
                onDragStart={() => onSelectSection(section.id)}
                onDragEnd={(e) => {
                  e.cancelBubble = true;
                  const dx = Math.round(e.target.x() - handlePos.x);
                  const dy = Math.round(e.target.y() - handlePos.y);
                  onMoveSection?.(section.id, {
                    x: Math.round(baseAnchor.x + dx),
                    y: Math.round(baseAnchor.y + dy),
                  });
                }}
              >
                <Rect
                  x={-4}
                  y={-10}
                  width={Math.max(76, label.length * 7 + 22)}
                  height={20}
                  cornerRadius={3}
                  fill={isActive ? "#FF4F14" : "#17150F"}
                  stroke={isActive ? "#F3EFE6" : "#6A6458"}
                  strokeWidth={1}
                />
                <Text
                  x={4}
                  y={-5}
                  text={`✥ ${label}`}
                  fill="#F3EFE6"
                  fontSize={10}
                  fontFamily="JetBrains Mono, monospace"
                  fontStyle="bold"
                />
              </Group>
            );
          })}

          {/* Draggable Individual Selected Seats (up to 50) */}
          {selectedSeatsList.map((seat) => (
            <Circle
              key={`drag-seat-${seat.id}`}
              x={seat.x}
              y={seat.y}
              radius={9}
              fill="rgba(255, 79, 20, 0.2)"
              stroke="#FF4F14"
              strokeWidth={2}
              draggable={Boolean(onMoveSeat)}
              onClick={(e) => {
                e.cancelBubble = true;
                onToggleSeat(seat.id);
              }}
              onTap={(e) => {
                e.cancelBubble = true;
                onToggleSeat(seat.id);
              }}
              onDragEnd={(e) => {
                e.cancelBubble = true;
                onMoveSeat?.(seat.id, {
                  x: Math.round(e.target.x()),
                  y: Math.round(e.target.y()),
                });
              }}
            />
          ))}
        </Layer>
      </Stage>
    </div>
  );
}

export default VenueBuilderCanvas;
