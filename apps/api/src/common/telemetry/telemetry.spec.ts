import { logs, SeverityNumber } from "@opentelemetry/api-logs";
import {
  OtelNestLogger,
  sanitizeLogString,
  redactTelemetryData,
} from "./otel-logger";
import { createTelemetryRuntime } from "../../telemetry";

describe("OpenTelemetry bootstrap & redacted OtelNestLogger [UTB-37]", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("remains inert when OTEL_ENABLED is false or NODE_ENV is test", async () => {
    const disabledRuntime = createTelemetryRuntime("urticketbuddy-api", {
      OTEL_ENABLED: false,
      NODE_ENV: "production",
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://lgtm:4318",
      OTEL_SERVICE_NAMESPACE: "urticketbuddy",
      OTEL_TRACES_SAMPLER_ARG: 1,
      LOG_JSON: true,
    });
    expect(disabledRuntime.enabled).toBe(false);
    expect(disabledRuntime.serviceName).toBe("urticketbuddy-api");
    expect(disabledRuntime.logJson).toBe(true);
    await expect(disabledRuntime.shutdown()).resolves.toBeUndefined();

    const testEnvRuntime = createTelemetryRuntime("urticketbuddy-api", {
      OTEL_ENABLED: true,
      NODE_ENV: "test",
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://127.0.0.1:4318",
      OTEL_SERVICE_NAME: "custom-api-svc",
      OTEL_SERVICE_NAMESPACE: "urticketbuddy",
      OTEL_TRACES_SAMPLER_ARG: 0.5,
      LOG_JSON: false,
    });
    expect(testEnvRuntime.enabled).toBe(false);
    expect(testEnvRuntime.serviceName).toBe("custom-api-svc");
  });

  it("redacts Bearer tokens, passwords, QR payloads, and master secrets from strings and objects", () => {
    const raw =
      'Auth header Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc.def and {"password":"super-secret","qrToken":"hmac-999"}';
    const sanitized = sanitizeLogString(raw);
    expect(sanitized).toContain("Bearer [REDACTED]");
    expect(sanitized).not.toContain("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9");
    expect(sanitized).not.toContain("super-secret");
    expect(sanitized).not.toContain("hmac-999");

    const redactedObj = redactTelemetryData({
      userId: "u-123",
      password: "secret-password",
      qrPayload: "raw-qr-payload",
      masterTicketSecret: "raw-master-secret",
      nested: {
        refreshToken: "rt-123",
        eventId: "ev-456",
      },
    });

    expect(redactedObj).toEqual({
      userId: "u-123",
      password: "[REDACTED]",
      qrPayload: "[REDACTED]",
      masterTicketSecret: "[REDACTED]",
      nested: {
        refreshToken: "[REDACTED]",
        eventId: "ev-456",
      },
    });
  });

  it("emits redacted OTLP log records with NestJS context when otelEnabled is true", () => {
    const emitMock = jest.fn();
    jest.spyOn(logs, "getLogger").mockReturnValue({
      emit: emitMock,
      enabled: () => true,
    });
    jest.spyOn(process.stdout, "write").mockImplementation(() => true);
    jest.spyOn(process.stderr, "write").mockImplementation(() => true);

    const logger = new OtelNestLogger("urticketbuddy-api", {
      json: true,
      otelEnabled: true,
    });

    logger.warn(
      "Rejected request with Bearer secret.jwt.token",
      { qrToken: "secret-qr", seatId: "SEC-A-1-1" },
      "GateService",
    );

    expect(emitMock).toHaveBeenCalledTimes(1);
    const emitted = emitMock.mock.calls[0][0];
    expect(emitted.severityNumber).toBe(SeverityNumber.WARN);
    expect(emitted.severityText).toBe("WARN");
    expect(String(emitted.body)).toContain("Bearer [REDACTED]");
    expect(String(emitted.body)).not.toContain("secret.jwt.token");
    expect(String(emitted.body)).not.toContain("secret-qr");
    expect(emitted.attributes).toMatchObject({
      "nestjs.context": "GateService",
      "service.name": "urticketbuddy-api",
    });
  });
});
