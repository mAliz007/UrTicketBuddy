import { describe, expect, it } from "vitest";
import {
  commitBuilderChange,
  createBuilderHistory,
  createDefaultArcSection,
  createDefaultGridSection,
  createDefaultTableSection,
  exportBuilderJson,
  generateBuilderSeats,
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
});
