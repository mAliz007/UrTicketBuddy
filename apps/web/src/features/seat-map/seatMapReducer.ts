import { create } from "zustand";
import { SeatState, type SeatStateEvent } from "@urticketbuddy/contracts";

export interface SeatMapState {
  statuses: Record<string, SeatState>;
  myHeldSeatIds: string[];
  expiresAt: number | null;
}

export type SeatMapAction =
  | {
      type: "SNAPSHOT";
      statuses: Record<string, SeatState>;
      myHeldSeatIds?: string[];
      expiresAt?: number | null;
    }
  | { type: "SOCKET_BATCH"; events: SeatStateEvent[] }
  | { type: "OPTIMISTIC_HOLD"; seatId: string }
  | { type: "HOLD_CONFIRMED"; seatIds: string[]; expiresAt: number }
  | { type: "HOLD_ROLLBACK"; seatId: string; conflictState?: SeatState }
  | { type: "RELEASE_SEAT"; seatId: string }
  | { type: "EXPIRE_MY_HOLDS" };

export const initialSeatMapState: SeatMapState = {
  statuses: {},
  myHeldSeatIds: [],
  expiresAt: null,
};

export function seatMapReducer(
  state: SeatMapState,
  action: SeatMapAction,
): SeatMapState {
  switch (action.type) {
    case "SNAPSHOT":
      return {
        statuses: { ...action.statuses },
        myHeldSeatIds: action.myHeldSeatIds ?? state.myHeldSeatIds,
        expiresAt:
          action.expiresAt !== undefined ? action.expiresAt : state.expiresAt,
      };
    case "SOCKET_BATCH": {
      const nextStatuses = { ...state.statuses };
      let nextHeld = state.myHeldSeatIds;
      for (const ev of action.events) {
        nextStatuses[ev.seatId] = ev.state;
        if (ev.state === SeatState.SOLD || ev.state === SeatState.AVAILABLE) {
          nextHeld = nextHeld.filter((id) => id !== ev.seatId);
        }
      }
      return {
        ...state,
        statuses: nextStatuses,
        myHeldSeatIds: nextHeld,
        expiresAt: nextHeld.length === 0 ? null : state.expiresAt,
      };
    }
    case "OPTIMISTIC_HOLD":
      return {
        ...state,
        statuses: { ...state.statuses, [action.seatId]: SeatState.HELD },
        myHeldSeatIds: state.myHeldSeatIds.includes(action.seatId)
          ? state.myHeldSeatIds
          : [...state.myHeldSeatIds, action.seatId],
      };
    case "HOLD_CONFIRMED": {
      const nextStatuses = { ...state.statuses };
      for (const id of action.seatIds) {
        nextStatuses[id] = SeatState.HELD;
      }
      const merged = Array.from(
        new Set([...state.myHeldSeatIds, ...action.seatIds]),
      );
      return {
        statuses: nextStatuses,
        myHeldSeatIds: merged,
        expiresAt: action.expiresAt,
      };
    }
    case "HOLD_ROLLBACK": {
      const nextHeld = state.myHeldSeatIds.filter((id) => id !== action.seatId);
      return {
        statuses: {
          ...state.statuses,
          [action.seatId]: action.conflictState ?? SeatState.HELD,
        },
        myHeldSeatIds: nextHeld,
        expiresAt: nextHeld.length === 0 ? null : state.expiresAt,
      };
    }
    case "RELEASE_SEAT": {
      const nextHeld = state.myHeldSeatIds.filter((id) => id !== action.seatId);
      return {
        statuses: {
          ...state.statuses,
          [action.seatId]: SeatState.AVAILABLE,
        },
        myHeldSeatIds: nextHeld,
        expiresAt: nextHeld.length === 0 ? null : state.expiresAt,
      };
    }
    case "EXPIRE_MY_HOLDS": {
      const nextStatuses = { ...state.statuses };
      for (const id of state.myHeldSeatIds) {
        if (nextStatuses[id] === SeatState.HELD) {
          nextStatuses[id] = SeatState.AVAILABLE;
        }
      }
      return {
        statuses: nextStatuses,
        myHeldSeatIds: [],
        expiresAt: null,
      };
    }
    default:
      return state;
  }
}

export function formatHoldCountdown(
  expiresAtMs: number | null,
  nowMs = Date.now(),
): { remainingMs: number; label: string; expired: boolean } {
  if (!expiresAtMs) {
    return { remainingMs: 0, label: "00:00", expired: true };
  }
  const remainingMs = Math.max(0, expiresAtMs - nowMs);
  const totalSec = Math.ceil(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return {
    remainingMs,
    label: `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`,
    expired: remainingMs <= 0,
  };
}

export interface ActiveHoldCart {
  eventId: string | null;
  eventTitle: string;
  seatIds: string[];
  unitPriceMinor: number;
  seatPricesMinor?: Record<string, number>;
  currency: string;
  expiresAt: number | null;
  setCart: (cart: {
    eventId: string;
    eventTitle: string;
    seatIds: string[];
    unitPriceMinor: number;
    seatPricesMinor?: Record<string, number>;
    currency?: string;
    expiresAt: number | null;
  }) => void;
  clearCart: () => void;
}

export const useSeatHoldCartStore = create<ActiveHoldCart>((set) => ({
  eventId: null,
  eventTitle: "",
  seatIds: [],
  unitPriceMinor: 5000,
  seatPricesMinor: undefined,
  currency: "PKR",
  expiresAt: null,
  setCart: (cart) =>
    set({
      ...cart,
      currency: cart.currency ?? "PKR",
    }),
  clearCart: () =>
    set({
      eventId: null,
      eventTitle: "",
      seatIds: [],
      unitPriceMinor: 5000,
      seatPricesMinor: undefined,
      currency: "PKR",
      expiresAt: null,
    }),
}));
