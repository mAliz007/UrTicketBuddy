# Observability Stack (`infra/observability/`)

Minimal, production-safe **LGTM (Loki, Grafana, Tempo, Prometheus + OpenTelemetry Collector)** setup for UrTicketBuddy powered by Grafana's multi-arch `grafana/otel-lgtm` image ([ADR-0003](../../docs/adr/0003-minimal-otel-lgtm-observability.md)).

---

## What Is Collected

| Signal      | Source in Backend (`api`, `realtime`, `worker`)                                                                                                                                                | Destination inside `utb_lgtm`                                        |
| :---------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------- |
| **Traces**  | `@opentelemetry/sdk-node` + `@opentelemetry/auto-instrumentations-node` (Express, NestJS, TypeORM/`pg`, Mongoose, `ioredis` command-only spans, Socket.IO) + `X-Request-Id` header correlation | **Tempo** (`uid: tempo`) via `http://lgtm:4318/v1/traces`            |
| **Metrics** | HTTP server request duration/status histograms + Node.js V8 heap, GC, and runtime metrics                                                                                                      | **Prometheus** (`uid: prometheus`) via `http://lgtm:4318/v1/metrics` |
| **Logs**    | `OtelNestLogger` (extends NestJS `ConsoleLogger` with `Bearer`/password/QR secret redaction + automatic `trace_id` & `span_id` correlation)                                                    | **Loki** (`uid: loki`) via `http://lgtm:4318/v1/logs`                |

All health check probes (`/health`, `/healthz`, `/api/v1/health`) and `fs` spans are filtered out automatically, and `ioredis` spans record only the Redis command name (`EVALSHA`, `SET`, `PUBLISH`) so tokens and QR nonces never leak into traces.

---

## Directory Contents

- `provisioning/dashboards.yaml`: Grafana file-based dashboard provider mounted into `/otel-lgtm/grafana/conf/provisioning/dashboards/urticketbuddy.yaml`.
- `dashboards/urticketbuddy-overview.json`: Pre-built **UrTicketBuddy — System & Concurrency Overview** home dashboard (RPS, `p50`/`p95` latency, `409` seat lock contention & `5xx` errors, V8 heap usage, redacted Loki log stream with 1-click Tempo links, and recent distributed traces).

---

## Quickstart (Local Development)

1. Start the standalone LGTM container:
   ```bash
   pnpm obs:up
   ```
2. Enable telemetry in your local `.env`:
   ```env
   OTEL_ENABLED=true
   OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4318
   LOG_JSON=false
   ```
3. Run backend services (`pnpm dev`) and open Grafana at **`http://localhost:3005`** (default local login: `admin` / `admin`).

---

## Accessing Live OCI Production Grafana (SSH Tunnel)

All `utb_lgtm` ports on the Oracle Cloud VM (`129.221.182.252`) bind strictly to **`127.0.0.1`** and are never exposed on the public internet.

1. Open an SSH tunnel from your laptop:
   ```bash
   ssh -i <path-to-oci.key> -L 3005:127.0.0.1:3005 ubuntu@129.221.182.252
   ```
2. Retrieve the auto-generated production admin password from `/opt/urticketbuddy/.env` on the VM:
   ```bash
   grep '^GRAFANA_ADMIN_' /opt/urticketbuddy/.env
   ```
3. Browse to **`http://localhost:3005`** — Grafana opens directly onto **UrTicketBuddy — System & Concurrency Overview**.

---

## High-Concurrency Load Tests (`k6`) Tips

- **Trace Sampling Under 1,000-VU Contention:** To keep tracing overhead near zero during full 1,000-VU stress runs (`infra/loadtests/*.js`), set `OTEL_TRACES_SAMPLER_ARG=0.1` (10% sampling) in `.env` and restart backend services.
- **Streaming Live `k6` Metrics into Grafana:** Because `utb_lgtm` exposes Prometheus locally on `127.0.0.1:9090`, you can stream live k6 benchmark runs straight into Prometheus:
  ```bash
  K6_PROMETHEUS_RW_SERVER_URL=http://127.0.0.1:9090/api/v1/write \
    k6 run -o experimental-prometheus-rw infra/loadtests/same-seat-1000.js
  ```
