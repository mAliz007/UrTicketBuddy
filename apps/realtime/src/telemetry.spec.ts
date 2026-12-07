import { OtelNestLogger, sanitizeLogString } from "./otel-logger";
import { createTelemetryRuntime } from "./telemetry";

describe("Realtime OpenTelemetry bootstrap & redacted logger [UTB-37]", () => {
  it("stays disabled in test mode and honors service name overrides", async () => {
    const runtime = createTelemetryRuntime("urticketbuddy-realtime", {
      OTEL_ENABLED: false,
      NODE_ENV: "production",
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://lgtm:4318",
      OTEL_SERVICE_NAME: "urticketbuddy-realtime-2",
      OTEL_SERVICE_NAMESPACE: "urticketbuddy",
      OTEL_TRACES_SAMPLER_ARG: 1,
      LOG_JSON: true,
    });

    expect(runtime.enabled).toBe(false);
    expect(runtime.serviceName).toBe("urticketbuddy-realtime-2");
    await expect(runtime.shutdown()).resolves.toBeUndefined();
  });

  it("redacts socket handshake tokens in log messages", () => {
    const sanitized = sanitizeLogString(
      'Socket handshake failed: Bearer eyJ.socket.jwt {"token":"raw-Handshake"}',
    );
    expect(sanitized).toContain("Bearer [REDACTED]");
    expect(sanitized).not.toContain("eyJ.socket.jwt");
    expect(sanitized).not.toContain("raw-Handshake");

    const logger = new OtelNestLogger("urticketbuddy-realtime", {
      json: false,
      otelEnabled: false,
    });
    expect(logger).toBeDefined();
  });
});
