import { IoAdapter } from "@nestjs/platform-socket.io";
import { loadEnv } from "@urticketbuddy/config";
import type { ServerOptions } from "socket.io";

export function isAllowedRealtimeOrigin(origin: string | undefined): boolean {
  const env = loadEnv();
  const allowedOrigins = (env.CORS_ORIGINS || "")
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);
  const isLocalhost =
    Boolean(origin) &&
    env.NODE_ENV !== "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin!);
  return !origin || allowedOrigins.includes(origin) || isLocalhost;
}

export const SOCKET_CORS_OPTIONS: NonNullable<ServerOptions["cors"]> = {
  origin: (
    requestOrigin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    callback(null, isAllowedRealtimeOrigin(requestOrigin));
  },
  credentials: true,
};

export class RealtimeIoAdapter extends IoAdapter {
  override createIOServer(port: number, options?: ServerOptions): unknown {
    return super.createIOServer(port, {
      ...options,
      cors: SOCKET_CORS_OPTIONS,
    });
  }
}
