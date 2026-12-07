# API Telemetry & Redacted OTLP Logging (`apps/api/src/common/telemetry/`)

OpenTelemetry bootstrap and zero-trust secret-redacting NestJS logger for `@urticketbuddy/api` (`UTB-37`, see [ADR-0003](../../../../../docs/adr/0003-minimal-otel-lgtm-observability.md) and [Observability Stack](../../../../../infra/observability/README.md)).

---

## Components

| File                 | Responsibility                                                                                                                                                                                                                                             |
| :------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `../../telemetry.ts` | Loaded on **line 1** of `src/main.ts` before `@nestjs/core`, `express`, `typeorm`, `mongoose`, or `ioredis` so OpenTelemetry auto-instrumentation monkey-patches attach cleanly. Exports `createTelemetryRuntime()` and the singleton `telemetry` runtime. |
| `otel-logger.ts`     | Implements `OtelNestLogger` (extending NestJS 11 `ConsoleLogger`), `sanitizeLogString()`, and `redactTelemetryData()`. Scrubs sensitive secrets before writing to `stdout` and before emitting OTLP `LogRecord`s via `@opentelemetry/api-logs`.            |
| `telemetry.spec.ts`  | Unit tests verifying inert no-op behavior when `OTEL_ENABLED=false` or `NODE_ENV=test`, recursive secret redaction, and OTLP log emission with `nestjs.context` and service metadata.                                                                      |

---

## Security & Zero-Trust Redaction Guarantees

1. **Redacted Fields & Patterns**:
   - Recursively replaces object keys matching `password`, `passwordHash`, `accessToken`, `refreshToken`, `authorization`, `cookie`, `token`, `qrToken`, `qrPayload`, `secret`, `clientSecret`, `masterSecret`, `masterTicketSecret`, `hmac`, `seed`, and `key` with `"[REDACTED]"`.
   - Scrubs inline `Bearer <jwt>` headers and serialized JSON secret properties from plain-text and `Error` stack strings.
2. **Command-Only Redis Spans**:
   - Configures `@opentelemetry/instrumentation-ioredis` with `dbStatementSerializer: (cmdName) => cmdName` so Redis spans record only the command verb (`EVALSHA`, `SET`, `GET`, `PUBLISH`), preventing JWTs, rate-limit keys, and `qr_nonce:<ticketId>:<window>` values from entering Tempo traces.
3. **Trace & Request Correlation**:
   - Every emitted OTLP log record automatically attaches active `trace_id` and `span_id` attributes so operators can jump directly from Loki logs to Tempo traces in Grafana.
   - `src/main.ts` generates or propagates `X-Request-Id` (`x-request-id`) on every incoming HTTP request, echoed in responses, `LogRedactionInterceptor` HTTP access logs (`[reqId=...]`), and `GlobalHttpExceptionFilter` error envelopes.
4. **Fail-Open Resilience**:
   - Disabled by default (`OTEL_ENABLED=false`) and always disabled in `NODE_ENV=test` so unit and Testcontainers E2E suites create zero background timers or network sockets.
   - Collector connection failures are caught silently and never impact customer request handling.

---

## Running Unit Tests

```bash
pnpm --filter @urticketbuddy/api test -- src/common/telemetry/telemetry.spec.ts
```
