# @urticketbuddy/worker

Background processing engine powered by NestJS, `@nestjs/schedule`, BullMQ, and `@urticketbuddy/redis-scripts`.

## Tech Stack

- NestJS 11
- `@nestjs/schedule` (Cron scheduler)
- `@urticketbuddy/redis-scripts` (`expire_due.lua` wrapper)
- `ioredis`
- `bullmq`
- TypeORM (`@urticketbuddy/db`, optional PostgreSQL sync)
- OpenTelemetry (`@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/api`, `@opentelemetry/api-logs`)

## Port & Endpoints

- Port: `3002` (Health check endpoint only, configured via `WORKER_PORT`)
- Health check: `GET /api/v1/health` (reports Redis status)

## Hold Expiry & Auto-Release Engine (`ExpiryModule` & `HoldExpiryProcessor`)

`ExpiryService` (`apps/worker/src/modules/expiry/expiry.service.ts`) drives the **1-second** hold-expiry sweep (`@Cron("*/1 * * * * *")`) with a 900ms distributed leader lease (`LEADER_LEASE_MS = 900`) and an overlap guard (`isRunning`) to prevent concurrent ticks. `HoldExpiryProcessor` (`apps/worker/src/processors/hold-expiry.processor.ts`) runs an active BullMQ worker (`autorun` enabled outside `test`) on queue `hold-expiry` to drain any ad-hoc `HoldExpiryJob` messages and clears stale repeatable jobs on startup.

### Execution Architecture

```text
[BullMQ hold-expiry (1s repeat) / Cron: every 1s]
       │
       ▼
1. Redis SCAN (`hold_expiry:{*}`, COUNT 100) ──► extract active eventIds
       │
       ▼
2. For each eventId:
   `redisScripts.expireDue(eventId, nowMs)` ──► executes `expire_due.lua`
       │
       ├──► 0 seats freed ──► next event
       │
       └──► >= 1 seats freed:
             ├──► 3. Redis PUBLISH `seat.state`
             │       payload: { eventId, seatIds, state: "AVAILABLE", source: "WORKER_EXPIRY" }
             └──► 4. (Optional) PostgreSQL `event_seats` sync
                     UPDATE status = 'AVAILABLE' WHERE eventId = :eventId AND seatId IN (...) AND status = 'HELD'
```

- **Resilience**: Per-event errors are isolated so one failing event does not block remaining events. If PostgreSQL is unavailable at startup or during a sync, the worker logs a warning and continues executing Redis expiry and Pub/Sub broadcasts.

## Environment Variables

Configured via `@urticketbuddy/config` (`loadEnv()`):

- `WORKER_PORT` (default `3002`)
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` (optional for `event_seats` sync)
- `OTEL_ENABLED`, `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_SERVICE_NAME` (`urticketbuddy-worker`), `OTEL_SERVICE_NAMESPACE`, `OTEL_TRACES_SAMPLER_ARG`, `LOG_JSON` (see [Observability Stack](../../infra/observability/README.md))

## BullMQ Processors & Queues

- `hold-expiry`: Handles releasing seats when 10-minute hold timers expire
- `search-index`: Idempotently syncs `index`, `update`, and `delete` event jobs (`PUBLISHED` only; removes `DRAFT`/`CANCELLED`) to Elasticsearch with exponential backoff retries (`packages/contracts` schemas)
- `order-notifications`: Dispatches email/SMS confirmations
- `ticket-seed-rotation`: Rotates HMAC QR seeds periodically

## Reindex CLI

Run `pnpm search:reindex` (from root) or `pnpm --filter @urticketbuddy/worker search:reindex` to build a new versioned index (`events_v<n+1>`) in batches from PostgreSQL, atomically swap the `events` alias via `updateAliases`, and delete prior versioned indices.

### Elasticsearch Environment Variables

- `ELASTICSEARCH_NODE`, `ELASTICSEARCH_USERNAME`, `ELASTICSEARCH_PASSWORD`, `ELASTICSEARCH_API_KEY`, `ELASTICSEARCH_INDEX_ALIAS` (defaults to `events`)

## Observability & OpenTelemetry (`UTB-37`)

- **Telemetry Bootstrap (`src/telemetry.ts`)**: Loaded first in `src/main.ts` when `OTEL_ENABLED=true` (disabled automatically in `NODE_ENV=test`), exporting TypeORM/`pg`, `ioredis` (command-name-only spans for `expire_due.lua` sweeps and BullMQ operations), and V8 heap/runtime metrics over OTLP HTTP while ignoring `/health` probes.
- **Secret-Safe Worker Logs (`src/otel-logger.ts`)**: `OtelNestLogger` scrubs `masterTicketSecret`, `Bearer` tokens, and credentials before writing structured JSON logs (`LOG_JSON=true`) and correlated OTLP log records to Loki.

## Testing

```bash
# Unit & Testcontainers integration tests (requires Docker for integration test)
pnpm --filter @urticketbuddy/worker test

# Unit tests only
pnpm --filter @urticketbuddy/worker test -- test/expiry.service.spec.ts src/health/health.controller.spec.ts src/telemetry.spec.ts
```
