import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  RoomJoinPayload,
  RoomLeavePayload,
  SeatStateEvent,
} from "@urticketbuddy/contracts";
import { SOCKET_EVENTS } from "./endpoints";
import { env } from "./env";

export interface UseSocketOptions {
  eventId?: string;
  enabled?: boolean;
  accessToken?: string | null;
  onSeatState?: (payload: SeatStateEvent) => void;
  onReconnect?: () => void;
}

export interface UseSocketResult {
  connected: boolean;
}

export function useSocket({
  eventId,
  enabled = true,
  accessToken,
  onSeatState,
  onReconnect,
}: UseSocketOptions): UseSocketResult {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const onSeatStateRef = useRef(onSeatState);
  const onReconnectRef = useRef(onReconnect);

  onSeatStateRef.current = onSeatState;
  onReconnectRef.current = onReconnect;

  useEffect(() => {
    if (!enabled || !eventId || env.VITE_USE_MOCKS) {
      setConnected(false);
      return;
    }

    const socket = io(env.VITE_REALTIME_URL || undefined, {
      withCredentials: true,
      autoConnect: true,
      auth: accessToken ? { token: accessToken } : undefined,
    });
    socketRef.current = socket;

    const joinPayload: RoomJoinPayload = { eventId };
    const leavePayload: RoomLeavePayload = { eventId };

    const handleConnect = () => {
      setConnected(true);
      socket.emit(SOCKET_EVENTS.roomJoin, joinPayload);
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleReconnect = () => {
      socket.emit(SOCKET_EVENTS.roomJoin, joinPayload);
      onReconnectRef.current?.();
    };

    const handleSeatState = (payload: SeatStateEvent) => {
      onSeatStateRef.current?.(payload);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.io.on("reconnect", handleReconnect);
    socket.on(SOCKET_EVENTS.seatState, handleSeatState);

    return () => {
      socket.emit(SOCKET_EVENTS.roomLeave, leavePayload);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.io.off("reconnect", handleReconnect);
      socket.off(SOCKET_EVENTS.seatState, handleSeatState);
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [eventId, enabled, accessToken]);

  return { connected };
}
