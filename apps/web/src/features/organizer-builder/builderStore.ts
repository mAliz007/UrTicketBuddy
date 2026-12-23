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

export interface BuilderStage {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuilderDocument {
  venueId?: string;
  name: string;
  stage: Point;
  stages: BuilderStage[];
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

export function createDefaultStage(index: number): BuilderStage {
  if (index <= 1) {
    return {
      id: "STAGE-1",
      label: "MAIN STAGE",
      x: 420,
      y: 70,
      width: 280,
      height: 44,
    };
  }
  return {
    id: `STAGE-${index}`,
    label: index === 2 ? "B-STAGE" : `STAGE ${index}`,
    x: 420 + ((index - 2) % 3) * 120,
    y: 260 + Math.floor((index - 2) / 3) * 90,
    width: 180,
    height: 40,
  };
}

export function getNextStageNumber(stages: BuilderStage[]): number {
  let max = 0;
  for (const stage of stages) {
    const match = /-(\d+)$/.exec(stage.id);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }
  return Math.max(max, stages.length) + 1;
}

export function getNextSectionNumber(
  sections: SectionConfig[],
  prefix: string,
): number {
  let max = 0;
  for (const sec of sections) {
    if (sec.id.startsWith(`${prefix}-`)) {
      const match = /-(\d+)$/.exec(sec.id);
      if (match) {
        max = Math.max(max, Number(match[1]));
      }
    }
  }
  return Math.max(max, sections.length) + 1;
}

export function createInitialBuilderDocument(): BuilderDocument {
  const defaultStage = createDefaultStage(1);
  return {
    name: "Main Arena Draft",
    stage: { x: defaultStage.x, y: defaultStage.y },
    stages: [defaultStage],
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
  const primaryStage = doc.stages[0];
  const primaryPoint = primaryStage
    ? { x: primaryStage.x, y: primaryStage.y }
    : doc.stage;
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
      stage: primaryStage ?? primaryPoint,
      stages: doc.stages,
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
    stage?: Point & {
      id?: string;
      label?: string;
      width?: number;
      height?: number;
    };
    stages?: BuilderStage[];
    obstructions?: ObstructionPolygon[];
    tiers?: BuilderTier[];
    seatTierOverrides?: Record<string, string>;
    seatPositionOverrides?: Record<string, Point>;
  };
  const disabledSeatIds = parsed.seats
    .filter((s) => s.state === "DISABLED")
    .map((s) => s.id);

  const restoredStages: BuilderStage[] = Array.isArray(meta.stages)
    ? meta.stages.map((st, idx) => ({
        id: st.id || `STAGE-${idx + 1}`,
        label: st.label || "STAGE",
        x: typeof st.x === "number" ? st.x : 420,
        y: typeof st.y === "number" ? st.y : 70,
        width: Math.max(40, Number(st.width) || 280),
        height: Math.max(20, Number(st.height) || 44),
      }))
    : meta.stage
      ? [
          {
            id: meta.stage.id || "STAGE-1",
            label: meta.stage.label || "MAIN STAGE",
            x: meta.stage.x,
            y: meta.stage.y,
            width: Math.max(40, Number(meta.stage.width) || 280),
            height: Math.max(20, Number(meta.stage.height) || 44),
          },
        ]
      : [createDefaultStage(1)];

  const firstStage = restoredStages[0];

  return {
    venueId: parsed.id,
    name: parsed.name,
    stage: firstStage
      ? { x: firstStage.x, y: firstStage.y }
      : (meta.stage ?? { x: 420, y: 70 }),
    stages: restoredStages,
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

export function createDefaultArcSection(
  index: number,
  existingArcCount = Math.max(0, index - 1),
): ArcSectionConfig {
  const band = existingArcCount % 3;
  const col = Math.floor(existingArcCount / 3);
  return {
    type: "arc",
    id: `ARC-${index}`,
    name: `Bowl ${index}`,
    center: { x: 420 + col * 340, y: 130 + band * 30 },
    thetaStart: 25,
    thetaEnd: 155,
    rInner: 170 + band * 135,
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

export interface VenueTemplatePreset {
  id: string;
  name: string;
  description: string;
  create: () => BuilderDocument;
}

export const VENUE_TEMPLATES: VenueTemplatePreset[] = [
  {
    id: "concert-arena",
    name: "Concert Arena",
    description: "Main stage + thrust B-stage, split VIP floor & upper bowls",
    create: () => ({
      name: "Concert Arena Draft",
      stage: { x: 460, y: 65 },
      stages: [
        {
          id: "STAGE-1",
          label: "MAIN STAGE",
          x: 460,
          y: 65,
          width: 340,
          height: 48,
        },
        {
          id: "STAGE-2",
          label: "THRUST B-STAGE",
          x: 460,
          y: 250,
          width: 140,
          height: 38,
        },
      ],
      dimensions: { width: 1200, height: 900 },
      sections: [
        {
          type: "grid",
          id: "GRID-1",
          name: "VIP Floor Left",
          origin: { x: 230, y: 145 },
          rows: 5,
          columns: 6,
          seatWidth: 20,
          gapX: 6,
          gapY: 8,
          staggerOffset: 0,
          aisleColumns: [],
          aisleWidth: 18,
          tierId: "tier-vip",
        },
        {
          type: "grid",
          id: "GRID-2",
          name: "VIP Floor Right",
          origin: { x: 560, y: 145 },
          rows: 5,
          columns: 6,
          seatWidth: 20,
          gapX: 6,
          gapY: 8,
          staggerOffset: 0,
          aisleColumns: [],
          aisleWidth: 18,
          tierId: "tier-vip",
        },
        {
          type: "arc",
          id: "ARC-1",
          name: "Lower Bowl",
          center: { x: 460, y: 170 },
          thetaStart: 20,
          thetaEnd: 160,
          rInner: 240,
          rowGap: 28,
          rows: 4,
          seatWidth: 20,
          gapX: 6,
          tierId: "tier-std",
        },
        {
          type: "arc",
          id: "ARC-2",
          name: "Upper Balcony",
          center: { x: 460, y: 185 },
          thetaStart: 20,
          thetaEnd: 160,
          rInner: 385,
          rowGap: 28,
          rows: 4,
          seatWidth: 20,
          gapX: 6,
          tierId: "tier-bal",
        },
      ],
      obstructions: [],
      tiers: DEFAULT_TIERS,
      seatTierOverrides: {},
      seatPositionOverrides: {},
      disabledSeatIds: [],
    }),
  },
  {
    id: "stadium-bowl",
    name: "360° Stadium",
    description: "Central field surrounded by North/South bowls & side stands",
    create: () => ({
      name: "National Stadium Draft",
      stage: { x: 500, y: 320 },
      stages: [
        {
          id: "STAGE-1",
          label: "CENTRAL PITCH / FIELD",
          x: 500,
          y: 320,
          width: 260,
          height: 130,
        },
      ],
      dimensions: { width: 1200, height: 850 },
      sections: [
        {
          type: "arc",
          id: "ARC-1",
          name: "South Bowl",
          center: { x: 500, y: 320 },
          thetaStart: 25,
          thetaEnd: 155,
          rInner: 210,
          rowGap: 26,
          rows: 4,
          seatWidth: 18,
          gapX: 6,
          tierId: "tier-vip",
        },
        {
          type: "arc",
          id: "ARC-2",
          name: "North Bowl",
          center: { x: 500, y: 320 },
          thetaStart: 205,
          thetaEnd: 335,
          rInner: 210,
          rowGap: 26,
          rows: 4,
          seatWidth: 18,
          gapX: 6,
          tierId: "tier-vip",
        },
        {
          type: "grid",
          id: "GRID-1",
          name: "West Stand",
          origin: { x: 160, y: 245 },
          rows: 6,
          columns: 5,
          seatWidth: 18,
          gapX: 6,
          gapY: 8,
          staggerOffset: 0,
          aisleColumns: [],
          aisleWidth: 16,
          tierId: "tier-std",
        },
        {
          type: "grid",
          id: "GRID-2",
          name: "East Stand",
          origin: { x: 710, y: 245 },
          rows: 6,
          columns: 5,
          seatWidth: 18,
          gapX: 6,
          gapY: 8,
          staggerOffset: 0,
          aisleColumns: [],
          aisleWidth: 16,
          tierId: "tier-std",
        },
      ],
      obstructions: [],
      tiers: DEFAULT_TIERS,
      seatTierOverrides: {},
      seatPositionOverrides: {},
      disabledSeatIds: [],
    }),
  },
  {
    id: "theater-hall",
    name: "Theater & Auditorium",
    description:
      "Wide proscenium stage with orchestra stalls & two balcony arcs",
    create: () => ({
      name: "Grand Auditorium Draft",
      stage: { x: 450, y: 65 },
      stages: [
        {
          id: "STAGE-1",
          label: "PROSCENIUM STAGE",
          x: 450,
          y: 65,
          width: 380,
          height: 52,
        },
      ],
      dimensions: { width: 1200, height: 850 },
      sections: [
        {
          type: "grid",
          id: "GRID-1",
          name: "Orchestra Stalls",
          origin: { x: 245, y: 145 },
          rows: 8,
          columns: 14,
          seatWidth: 20,
          gapX: 6,
          gapY: 7,
          staggerOffset: 8,
          aisleColumns: [7],
          aisleWidth: 26,
          tierId: "tier-vip",
        },
        {
          type: "arc",
          id: "ARC-1",
          name: "Mezzanine",
          center: { x: 450, y: 170 },
          thetaStart: 25,
          thetaEnd: 155,
          rInner: 290,
          rowGap: 26,
          rows: 3,
          seatWidth: 18,
          gapX: 6,
          tierId: "tier-std",
        },
        {
          type: "arc",
          id: "ARC-2",
          name: "Upper Balcony",
          center: { x: 450, y: 185 },
          thetaStart: 25,
          thetaEnd: 155,
          rInner: 400,
          rowGap: 26,
          rows: 3,
          seatWidth: 18,
          gapX: 6,
          tierId: "tier-bal",
        },
      ],
      obstructions: [],
      tiers: DEFAULT_TIERS,
      seatTierOverrides: {},
      seatPositionOverrides: {},
      disabledSeatIds: [],
    }),
  },
  {
    id: "gala-banquet",
    name: "VIP Gala / Banquet",
    description: "Main stage, runway catwalk & 6 round banquet table clusters",
    create: () => ({
      name: "VIP Gala Hall Draft",
      stage: { x: 450, y: 65 },
      stages: [
        {
          id: "STAGE-1",
          label: "MAIN STAGE",
          x: 450,
          y: 65,
          width: 300,
          height: 44,
        },
        {
          id: "STAGE-2",
          label: "RUNWAY",
          x: 450,
          y: 155,
          width: 90,
          height: 130,
        },
      ],
      dimensions: { width: 1200, height: 800 },
      sections: [
        {
          type: "table",
          id: "TBL-1",
          name: "Table 1",
          center: { x: 250, y: 260 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-vip",
        },
        {
          type: "table",
          id: "TBL-2",
          name: "Table 2",
          center: { x: 450, y: 310 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-vip",
        },
        {
          type: "table",
          id: "TBL-3",
          name: "Table 3",
          center: { x: 650, y: 260 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-vip",
        },
        {
          type: "table",
          id: "TBL-4",
          name: "Table 4",
          center: { x: 250, y: 420 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-std",
        },
        {
          type: "table",
          id: "TBL-5",
          name: "Table 5",
          center: { x: 450, y: 460 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-std",
        },
        {
          type: "table",
          id: "TBL-6",
          name: "Table 6",
          center: { x: 650, y: 420 },
          tableRadius: 34,
          seatCount: 8,
          seatWidth: 18,
          startAngle: 0,
          tierId: "tier-std",
        },
      ],
      obstructions: [],
      tiers: DEFAULT_TIERS,
      seatTierOverrides: {},
      seatPositionOverrides: {},
      disabledSeatIds: [],
    }),
  },
  {
    id: "blank-canvas",
    name: "Blank Canvas",
    description: "Empty venue with a single resizable stage",
    create: () => ({
      name: "Custom Venue Draft",
      stage: { x: 420, y: 70 },
      stages: [createDefaultStage(1)],
      dimensions: { width: 1200, height: 800 },
      sections: [],
      obstructions: [],
      tiers: DEFAULT_TIERS,
      seatTierOverrides: {},
      seatPositionOverrides: {},
      disabledSeatIds: [],
    }),
  },
];
