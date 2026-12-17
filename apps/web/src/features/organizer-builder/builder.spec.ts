import { describe, expect, it } from "vitest";
import {
  VENUE_TEMPLATES,
  commitBuilderChange,
  createBuilderHistory,
  createDefaultArcSection,
  createDefaultGridSection,
  createDefaultTableSection,
  exportBuilderJson,
  generateBuilderSeats,
  getNextSectionNumber,
  importBuilderJson,
  redoBuilder,
  undoBuilder,
} from "./builderStore";

describe("Organizer Venue Builder command stack & serialization (UTB-10)", () => {
  it("supports undo and redo across document edits", () => {
    let history = createBuilderHistory();
    expect(history.past).toHaveLength(0);
    expect(history.present.sections).toHaveLength(1);

    const addedArc = {
      ...history.present,
      sections: [...history.present.sections, createDefaultArcSection(2)],
    };
    history = commitBuilderChange(history, addedArc);
    expect(history.present.sections).toHaveLength(2);
    expect(history.past).toHaveLength(1);

    history = undoBuilder(history);
    expect(history.present.sections).toHaveLength(1);
    expect(history.future).toHaveLength(1);

    history = redoBuilder(history);
    expect(history.present.sections).toHaveLength(2);
    expect(history.future).toHaveLength(0);
  });

  it("round-trips exportBuilderJson and importBuilderJson via parseLayout", () => {
    const initial = createBuilderHistory().present;
    const withAllPrimitives = {
      ...initial,
      name: "Round Trip Arena",
      sections: [
        initial.sections[0],
        createDefaultArcSection(2),
        createDefaultTableSection(3),
      ],
    };

    const json = exportBuilderJson(withAllPrimitives);
    const reimported = importBuilderJson(json);

    expect(reimported.name).toBe("Round Trip Arena");
    expect(reimported.sections).toHaveLength(3);
    expect(generateBuilderSeats(reimported).length).toBe(
      generateBuilderSeats(withAllPrimitives).length,
    );
  });

  it("generates 5,000 seats cleanly via @urticketbuddy/venue-engine", () => {
    const base = createBuilderHistory().present;
    const largeGrid = {
      ...createDefaultGridSection(1),
      rows: 50,
      columns: 100,
    };
    const start = performance.now();
    const seats = generateBuilderSeats({ ...base, sections: [largeGrid] });
    const elapsedMs = performance.now() - start;

    expect(seats).toHaveLength(5000);
    expect(elapsedMs).toBeLessThan(1000);
  });

  it("places consecutive bowls cleanly separated without colliding IDs or coordinates", () => {
    const arc1 = createDefaultArcSection(1, 0);
    const arc2 = createDefaultArcSection(2, 1);
    expect(arc1.id).not.toBe(arc2.id);
    expect(arc2.rInner).toBeGreaterThan(arc1.rInner + 100);
    const base = createBuilderHistory().present;
    const seats = generateBuilderSeats({ ...base, sections: [arc1, arc2] });
    const coords = new Set(
      seats.map((s) => `${Math.round(s.x)}:${Math.round(s.y)}`),
    );
    expect(coords.size).toBe(seats.length);
  });

  it("round-trips multi-stage sizes and all VENUE_TEMPLATES generate cleanly", () => {
    const base = createBuilderHistory().present;
    const multiStageDoc = {
      ...base,
      stages: [
        {
          id: "STAGE-1",
          label: "MAIN STAGE",
          x: 400,
          y: 70,
          width: 340,
          height: 55,
        },
        {
          id: "STAGE-2",
          label: "CATWALK",
          x: 400,
          y: 200,
          width: 90,
          height: 140,
        },
      ],
    };
    const reimported = importBuilderJson(exportBuilderJson(multiStageDoc));
    expect(reimported.stages).toHaveLength(2);
    expect(reimported.stages[1]).toMatchObject({
      label: "CATWALK",
      width: 90,
      height: 140,
    });

    const zeroStageDoc = { ...base, stages: [] };
    expect(
      importBuilderJson(exportBuilderJson(zeroStageDoc)).stages,
    ).toHaveLength(0);

    expect(VENUE_TEMPLATES.length).toBeGreaterThanOrEqual(5);
    for (const preset of VENUE_TEMPLATES) {
      const doc = preset.create();
      expect(getNextSectionNumber(doc.sections, "ARC")).toBeGreaterThanOrEqual(
        preset.id === "blank-canvas" ? 1 : 2,
      );
      const generated = generateBuilderSeats(doc);
      if (preset.id !== "blank-canvas") {
        expect(generated.length).toBeGreaterThan(0);
      }
    }
  });
});
