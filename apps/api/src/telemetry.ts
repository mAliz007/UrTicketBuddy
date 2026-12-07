import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { startNodeSdk } from "@opentelemetry/sdk-node";
import { loadEnv } from "@urticketbuddy/config";

export interface TelemetryConfigInput {
  NODE_ENV: "development" | "production" | "test";
  OTEL_ENABLED: boolean;
  OTEL_EXPORTER_OTLP_ENDPOINT: string;
  OTEL_SERVICE_NAME?: string;
  OTEL_SERVICE_NAMESPACE: string;
  OTEL_TRACES_SAMPLER_ARG: number;
  LOG_JSON: boolean;
}

export interface TelemetryRuntime {
  enabled: boolean;
  serviceName: string;
  logJson: boolean;
  shutdown: () => Promise<void>;
}

export function createTelemetryRuntime(
  defaultServiceName: string,
  configOverride?: TelemetryConfigInput,
): TelemetryRuntime {
  const cfg = configOverride ?? loadEnv();
  const serviceName = cfg.OTEL_SERVICE_NAME || defaultServiceName;

  if (!cfg.OTEL_ENABLED || cfg.NODE_ENV === "test") {
    return {
      enabled: false,
      serviceName,
      logJson: cfg.LOG_JSON,
      shutdown: async () => undefined,
    };
  }

  try {
    process.env.OTEL_SERVICE_NAME = serviceName;
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT = cfg.OTEL_EXPORTER_OTLP_ENDPOINT;
    process.env.OTEL_EXPORTER_OTLP_PROTOCOL ??= "http/json";
    process.env.OTEL_TRACES_EXPORTER ??= "otlp";
    process.env.OTEL_METRICS_EXPORTER ??= "otlp";
    process.env.OTEL_LOGS_EXPORTER ??= "otlp";
    process.env.OTEL_TRACES_SAMPLER ??= "parentbased_traceidratio";
    process.env.OTEL_TRACES_SAMPLER_ARG = String(cfg.OTEL_TRACES_SAMPLER_ARG);

    const sdk = startNodeSdk({
      resourceAttributes: {
        "service.name": serviceName,
        "service.namespace": cfg.OTEL_SERVICE_NAMESPACE,
        "deployment.environment.name": cfg.NODE_ENV,
      },
      instrumentations: [
        getNodeAutoInstrumentations({
          "@opentelemetry/instrumentation-fs": { enabled: false },
          "@opentelemetry/instrumentation-http": {
            ignoreIncomingRequestHook: (req) => {
              const url = req.url ?? "";
              return (
                url === "/health" ||
                url === "/health/" ||
                url === "/healthz" ||
                url.startsWith("/api/v1/health")
              );
            },
          },
          "@opentelemetry/instrumentation-ioredis": {
            // Emit command name only so tokens, QR nonces, and user keys never enter spans
            dbStatementSerializer: (cmdName) => cmdName,
          },
        }),
      ],
    });

    let shuttingDown = false;
    const shutdown = async (): Promise<void> => {
      if (shuttingDown) {
        return;
      }
      shuttingDown = true;
      try {
        await sdk.shutdown();
      } catch {
        // Ignore shutdown flush timeouts
      }
    };

    process.once("SIGTERM", () => {
      void shutdown();
    });
    process.once("SIGINT", () => {
      void shutdown();
    });

    return {
      enabled: true,
      serviceName,
      logJson: cfg.LOG_JSON,
      shutdown,
    };
  } catch {
    return {
      enabled: false,
      serviceName,
      logJson: cfg.LOG_JSON,
      shutdown: async () => undefined,
    };
  }
}

export const telemetry = createTelemetryRuntime("urticketbuddy-api");
