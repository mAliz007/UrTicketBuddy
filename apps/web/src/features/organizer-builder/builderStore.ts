import type {
  ArcSectionConfig,
  GridSectionConfig,
  Point,
  SeatNode,
  SectionConfig,
  TableClusterConfig,
  VenueLayout,
} from "@urticketbuddy/contracts";
import {
  degToRad,
  generateArc,
  generateGrid,
  generateTableCluster,
  parseLayout,
  serializeLayout,
} from "@urticketbuddy/venue-engine";

export interface ObstructionPolygon {
  id: string;
  name: string;
  points: Point[];
}

export interface BuilderTier {
  id: string;
  name: string;
  priceMinor: number;
  color: string;
}

export interface BuilderDocument {
  venueId?: string;
  name: string;
  stage: Point;
  dimensions: { width: number; height: number };
  sections: SectionConfig[];
  obstructions: ObstructionPolygon[];
  tiers: BuilderTier[];
  seatTierOverrides: Record<string, string>;
  seatPositionOverrides: Record<string, Point>;
  disabledSeatIds: string[];
}

export interface BuilderHistory {
  past: BuilderDocument[];
  present: BuilderDocument;
  future: BuilderDocument[];
}

export const DEFAULT_TIERS: BuilderTier[] = [
  { id: "tier-vip", name: "VIP Floor", priceMinor: 15000, color: "#C2380A" },
  { id: "tier-std", name: "Standard", priceMinor: 7500, color: "#B88900" },
  { id: "tier-bal", name: "Balcony", priceMinor: 4500, color: "#6A6458" },
];

export function createInitialBuilderDocument(): BuilderDocument {
  return {
    name: "Main Arena Draft",
    stage: { x: 420, y: 70 },
    dimensions: { width: 1200, height: 800 },
    sections: [
      {
        type: "grid",
        id: "SEC-A",
        name: "Floor A",
        origin: { x: 240, y: 150 },
        rows: 5,
        columns: 10,
        seatWidth: 22,
        gapX: 6,
        gapY: 8,
        staggerOffset: 0,
        aisleColumns: [5],
        aisleWidth: 24,
        tierId: "tier-vip",
      },
    ],
    obstructions: [],
    tiers: DEFAULT_TIERS,
    seatTierOverrides: {},
    seatPositionOverrides: {},
    disabledSeatIds: [],
  };
}

export function createBuilderHistory(
  initial: BuilderDocument = createInitialBuilderDocument(),
): BuilderHistory {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function commitBuilderChange(
  history: BuilderHistory,
  next: BuilderDocument,
): BuilderHistory {
  return {
    past: [...history.past.slice(-49), history.present],
    present: next,
    future: [],
  };
}

export function undoBuilder(history: BuilderHistory): BuilderHistory {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoBuilder(history: BuilderHistory): BuilderHistory {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return {
    past: [...history.past, history.present],
    present: next,
    future: rest,
  };
}

function pointInPolygon(point: Point, polygon: Point[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Generates all SeatNodes from sections using @urticketbuddy/venue-engine
 * (never reimplementing layout geometry in the UI).
 */
export function generateBuilderSeats(doc: BuilderDocument): SeatNode[] {
  const disabledSet = new Set(doc.disabledSeatIds);
  const rawSeats: SeatNode[] = [];

  for (const section of doc.sections) {
    if (section.type === "grid") {
      rawSeats.push(
        ...generateGrid({
          sectionId: section.id,
          origin: section.origin,
          rows: section.rows,
          columns: section.columns,
          seatWidth: section.seatWidth,
          gapX: section.gapX,
          gapY: section.gapY,
          staggerOffset: section.staggerOffset,
          aisleColumns: section.aisleColumns,
          aisleWidth: section.aisleWidth,
          tierId: section.tierId,
        }),
      );
    } else if (section.type === "arc") {
      rawSeats.push(
        ...generateArc({
          sectionId: section.id,
          center: section.center,
          thetaStart: section.thetaStart,
          thetaEnd: section.thetaEnd,
          rInner: section.rInner,
          rowGap: section.rowGap,
          rows: section.rows,
          seatWidth: section.seatWidth,
          gapX: section.gapX,
          tierId: section.tierId,
          isDegrees: true,
        }),
      );
    } else if (section.type === "table") {
      const group = generateTableCluster({
        sectionId: section.id,
        center: section.center,
        tableRadius: section.tableRadius,
        seatCount: section.seatCount,
        seatWidth: section.seatWidth,
        startAngle: section.startAngle,
        tierId: section.tierId,
        isDegrees: true,
      });
      rawSeats.push(...group.seats);
    }
  }

  return rawSeats.map((seat) => {
    const posOverride = doc.seatPositionOverrides?.[seat.id];
    const x = posOverride ? posOverride.x : seat.x;
    const y = posOverride ? posOverride.y : seat.y;
    const obstructed = doc.obstructions.some((obs) =>
      pointInPolygon({ x, y }, obs.points),
    );
    const tierId = doc.seatTierOverrides[seat.id] ?? seat.tierId;
    const isDisabled = obstructed || disabledSet.has(seat.id);
    return {
      ...seat,
      x,
      y,
      ...(tierId ? { tierId } : {}),
      ...(isDisabled ? { state: "DISABLED" as const } : {}),
    };
  });
}

export function buildVenueLayoutFromDocument(
  doc: BuilderDocument,
): VenueLayout {
  const seats = generateBuilderSeats(doc);
  return serializeLayout({
    schemaVersion: 1,
    ...(doc.venueId ? { id: doc.venueId } : {}),
    name: doc.name,
    dimensions: doc.dimensions,
    sections: doc.sections,
    seats: seats.map((seat) => ({
      ...seat,
      rotation: degToRad(seat.rotation),
    })),
    metadata: {
      stage: doc.stage,
      obstructions: doc.obstructions,
      tiers: doc.tiers,
      seatTierOverrides: doc.seatTierOverrides,
      seatPositionOverrides: doc.seatPositionOverrides,
    },
  });
}

export function exportBuilderJson(doc: BuilderDocument): string {
  return JSON.stringify(buildVenueLayoutFromDocument(doc), null, 2);
}

export function importBuilderJson(rawJson: string): BuilderDocument {
  const parsed = parseLayout(rawJson);
  const meta = (parsed.metadata ?? {}) as {
    stage?: Point;
    obstructions?: ObstructionPolygon[];
    tiers?: BuilderTier[];
    seatTierOverrides?: Record<string, string>;
    seatPositionOverrides?: Record<string, Point>;
  };
  const disabledSeatIds = parsed.seats
    .filter((s) => s.state === "DISABLED")
    .map((s) => s.id);

  return {
    venueId: parsed.id,
    name: parsed.name,
    stage: meta.stage ?? { x: 420, y: 70 },
    dimensions: parsed.dimensions ?? { width: 1200, height: 800 },
    sections: parsed.sections,
    obstructions: Array.isArray(meta.obstructions) ? meta.obstructions : [],
    tiers:
      Array.isArray(meta.tiers) && meta.tiers.length > 0
        ? meta.tiers
        : DEFAULT_TIERS,
    seatTierOverrides: meta.seatTierOverrides ?? {},
    seatPositionOverrides: meta.seatPositionOverrides ?? {},
    disabledSeatIds,
  };
}

export function createDefaultGridSection(index: number): GridSectionConfig {
  return {
    type: "grid",
    id: `GRID-${index}`,
    name: `Grid ${index}`,
    origin: { x: 180 + index * 40, y: 180 + index * 30 },
    rows: 5,
    columns: 10,
    seatWidth: 22,
    gapX: 6,
    gapY: 8,
    staggerOffset: 0,
    aisleColumns: [],
    aisleWidth: 20,
    tierId: "tier-std",
  };
}

export function createDefaultArcSection(index: number): ArcSectionConfig {
  return {
    type: "arc",
    id: `ARC-${index}`,
    name: `Bowl ${index}`,
    center: { x: 420, y: 140 },
    thetaStart: 25,
    thetaEnd: 155,
    rInner: 180 + index * 25,
    rowGap: 28,
    rows: 4,
    seatWidth: 20,
    gapX: 6,
    tierId: "tier-bal",
  };
}

export function createDefaultTableSection(index: number): TableClusterConfig {
  return {
    type: "table",
    id: `TBL-${index}`,
    name: `Table ${index}`,
    center: { x: 260 + index * 90, y: 420 },
    tableRadius: 34,
    seatCount: 8,
    seatWidth: 18,
    startAngle: 0,
    tierId: "tier-vip",
  };
}
