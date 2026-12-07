import { describe, expect, it } from "vitest";
import { SeatState } from "@urticketbuddy/contracts";
import {
  formatHoldCountdown,
  initialSeatMapState,
  seatMapReducer,
} from "./seatMapReducer";

describe("seatMapReducer & hold countdown (UTB-12)", () => {
  it("applies optimistic hold and rolls back cleanly on 409 conflict", () => {
    let state = seatMapReducer(initialSeatMapState, {
      type: "OPTIMISTIC_HOLD",
      seatId: "FLOOR-A-A-1",
    });
    expect(state.statuses["FLOOR-A-A-1"]).toBe(SeatState.HELD);
    expect(state.myHeldSeatIds).toEqual(["FLOOR-A-A-1"]);

    state = seatMapReducer(state, {
      type: "HOLD_ROLLBACK",
      seatId: "FLOOR-A-A-1",
      conflictState: SeatState.HELD,
    });
    expect(state.myHeldSeatIds).toEqual([]);
    expect(state.statuses["FLOOR-A-A-1"]).toBe(SeatState.HELD);
  });

  it("applies batched socket seat:state updates", () => {
    const confirmed = seatMapReducer(initialSeatMapState, {
      type: "HOLD_CONFIRMED",
      seatIds: ["FLOOR-A-A-1"],
      expiresAt: 1_700_000_600_000,
    });
    const updated = seatMapReducer(confirmed, {
      type: "SOCKET_BATCH",
      events: [
        {
          eventId: "00000000-0000-4000-8000-000000000001",
          seatIds: ["FLOOR-A-A-2"],
          state: SeatState.SOLD,
        },
      ],
    });
    expect(updated.statuses["FLOOR-A-A-2"]).toBe(SeatState.SOLD);
    expect(updated.myHeldSeatIds).toEqual(["FLOOR-A-A-1"]);
  });

  it("formats countdown from server expiresAt and flags expiry", () => {
    const now = 1_700_000_000_000;
    expect(formatHoldCountdown(now + 125_000, now)).toEqual({
      remainingMs: 125_000,
      label: "02:05",
      expired: false,
    });
    expect(formatHoldCountdown(now - 1000, now).expired).toBe(true);
  });
});
