# 3. Minimal Single-Container LGTM Observability on OCI Always Free (ADR-0003)

## Status

Accepted (Complements ADR-0001 D-5/D-6 and ADR-0002)

## Context

UrTicketBuddy operates three Node.js/NestJS backend microservices (`apps/api`, `apps/realtime` with 2 replicas, and `apps/worker`) alongside PostgreSQL + PgBouncer, MongoDB, Redis Stack (Lua seat locks + Pub/Sub + BullMQ), and Elasticsearch on a single **Oracle Cloud Infrastructure (OCI) Always Free ARM64 (`VM.Standard.A1.Flex`)** host (`129.221.182.252`).

Investigating high-concurrency seat contention (`409` vs `201`), cross-service latency (`api` → Redis/Postgres → `realtime` / `worker`), and structured production errors requires unified **Logs, Dashboards, Distributed Traces, and Metrics**. However:

1. Deploying a full multi-tenant **Mimir** + distributed Loki/Tempo + Promtail/Alloy cluster adds 6–8 extra containers, ~3–5 GB RAM, complex S3/MinIO object-store configs, and significant image disk pressure against the OCI boot volume during sequential `cd.yml` Docker builds.
2. Mounting `/var/run/docker.sock` into a root log-scraping agent increases host attack surface.
3. Nesting observability inside `docker-compose.prod.yml` would tear down Grafana and drop telemetry during `docker compose -f docker-compose.prod.yml down` deployments.

## Decision

We adopt a **minimal, decoupled OpenTelemetry + `grafana/otel-lgtm` architecture**:

1. **Single-Container LGTM Backend (`docker-compose.observability.yml`)**:
   - Run Grafana's official multi-architecture (`linux/arm64`, `linux/amd64`) `grafana/otel-lgtm` container (`utb_lgtm`), bundling **OpenTelemetry Collector, Prometheus (in place of Mimir), Loki, Tempo, and Grafana** with pre-wired datasources and persistent `/data` storage (`lgtm_data`), capped at `1536m` RAM.
   - Manage `docker-compose.observability.yml` independently of `docker-compose.prod.yml`, attaching `utb_lgtm` to `urticketbuddy-prod_urticketbuddy_network` via network alias `lgtm` during CD so deployments never interrupt monitoring or prune the LGTM image.
2. **Zero Public Ingress Surface**:
   - Bind all host ports strictly to loopback (`127.0.0.1:3005` for Grafana UI, `127.0.0.1:4317/4318` for OTLP, `127.0.0.1:9090` for Prometheus). Operators access Grafana exclusively via SSH local port forwarding (`ssh -L 3005:127.0.0.1:3005`).
3. **Direct OTLP Instrumentation & Zero-Trust Redaction**:
   - Initialize `@opentelemetry/sdk-node` (`startNodeSdk`) + `@opentelemetry/auto-instrumentations-node` at entrypoint load time (`telemetry.ts`) in `api`, `realtime`, and `worker` (gated by `OTEL_ENABLED`, inert in `NODE_ENV=test`, configurable via `OTEL_TRACES_SAMPLER_ARG`).
   - Ship structured logs directly over OTLP HTTP (`/v1/logs`) through `OtelNestLogger` after stripping `Bearer` tokens, passwords, cookies, and dynamic QR HMAC secrets, and serialize only Redis command names (`cmdName`) in `ioredis` spans.

## Consequences

- **Low Footprint & Zero Config Bloat**: Full traces, metrics, and logs run in 1 container (~0.8–1.5 GB RAM) with zero Prometheus/Loki/Tempo YAML maintenance, keeping engineering focus on core ticketing features and the web frontend.
- **Security Preserved**: Zero new public ports on `129.221.182.252`, no `/var/run/docker.sock` mount, and strict secret redaction across logs and Redis spans.
- **Vendor-Neutral Portability**: Because applications emit standard OpenTelemetry (`OTLP HTTP`), switching later to Grafana Cloud, Datadog, or a multi-node Prometheus/Tempo/Loki K3s stack requires only changing `OTEL_EXPORTER_OTLP_ENDPOINT`.
