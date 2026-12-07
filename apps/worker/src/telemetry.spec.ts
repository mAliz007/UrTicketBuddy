import { OtelNestLogger, sanitizeLogString } from "./otel-logger";
import { createTelemetryRuntime } from "./telemetry";

describe("Worker OpenTelemetry bootstrap & redacted logger [UTB-37]", () => {
  it("stays disabled when OTEL_ENABLED is false", async () => {
    const runtime = createTelemetryRuntime("urticketbuddy-worker", {
      OTEL_ENABLED: false,
      NODE_ENV: "production",
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://lgtm:4318",
      OTEL_SERVICE_NAMESPACE: "urticketbuddy",
      OTEL_TRACES_SAMPLER_ARG: 1,
      LOG_JSON: true,
    });

    expect(runtime.enabled).toBe(false);
    expect(runtime.serviceName).toBe("urticketbuddy-worker");
    await expect(runtime.shutdown()).resolves.toBeUndefined();
  });

  it("redacts master secrets and tokens from worker job logs", () => {
    const sanitized = sanitizeLogString(
      'Seed rotation error {"masterTicketSecret":"super-secret-seed-key"}',
    );
    expect(sanitized).not.toContain("super-secret-seed-key");
    expect(sanitized).toContain("[REDACTED]");

    const logger = new OtelNestLogger("urticketbuddy-worker", {
      json: true,
      otelEnabled: false,
    });
    expect(logger).toBeDefined();
  });
});
