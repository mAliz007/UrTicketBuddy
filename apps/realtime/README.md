# @urticketbuddy/realtime

High-concurrency WebSocket gateway for seat state updates and room broadcasts.

## Tech Stack

- NestJS 11
- Socket.io with Redis adapter
- ioredis
- OpenTelemetry (`@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/api`, `@opentelemetry/api-logs`)

## Port & Endpoints

- Port: `3001` (Replica 1), `3011` (Replica 2 under `docker compose --profile scale`)
- Health check: `GET /api/v1/health` (reports Redis status)
- Socket events & security (see [Realtime Gateway](src/gateway/README.md)):
  - **JWT Handshake Auth**: Validates HMAC-SHA256 JWT token via `handshake.auth.token`, `Authorization: Bearer`, or `query.token` before allowing connection.
  - **Credentialed CORS (`RealtimeIoAdapter`)**: `RealtimeIoAdapter` and `SOCKET_CORS_OPTIONS` (`src/cors.config.ts`) validate `CORS_ORIGINS` plus `localhost` / `127.0.0.1` when `NODE_ENV !== "production"` with `credentials: true`, echoing the exact `Origin` header instead of `*`.
  - **Redis Adapter**: Configured with `@socket.io/redis-adapter` for horizontal multi-replica room broadcasting behind Nginx `realtime_upstream`.
  - **Room Management**: Client emits `room:join` / `room:leave` with `{ eventId }` (or `join-event`) to join/leave `event:{eventId}`.
  - **State Broadcasts**: Server subscribes to Redis Pub/Sub channel `seat.state` (and `seat-updates:*`) and emits `seat:state` (and `seats-updated`) to room `event:{eventId}`.

## Observability & OpenTelemetry (`UTB-37`)

- **Early-Load SDK Bootstrap (`src/telemetry.ts`)**: Imported first in `src/main.ts` to auto-instrument HTTP, Socket.IO, `ioredis` (command-name-only spans), and V8 runtime metrics when `OTEL_ENABLED=true` (inert when `false` or `NODE_ENV=test`). Supports per-replica `OTEL_SERVICE_NAME` overrides (`urticketbuddy-realtime`, `urticketbuddy-realtime-2`).
- **Redacted OTLP Logging (`src/otel-logger.ts`)**: Extends NestJS `ConsoleLogger` (`LOG_JSON`) to strip `Bearer` and handshake `token` secrets before forwarding `trace_id`/`span_id`-correlated logs over OTLP HTTP to `grafana/otel-lgtm` (see [Observability Stack](../../infra/observability/README.md)).

## Testing

```bash
pnpm --filter @urticketbuddy/realtime lint
pnpm --filter @urticketbuddy/realtime typecheck
pnpm --filter @urticketbuddy/realtime test
```
