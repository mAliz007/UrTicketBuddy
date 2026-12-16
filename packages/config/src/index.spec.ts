import { envSchema, loadEnv } from "./index";

describe("packages/config env loader", () => {
  it("should validate default environment correctly", () => {
    const parsed = envSchema.safeParse({});
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.API_PORT).toBe(3000);
      expect(parsed.data.POSTGRES_PORT).toBe(6432);
      expect(parsed.data.NODE_ENV).toBe("development");
      expect(parsed.data.STORAGE_PROVIDER).toBe("local");
      expect(parsed.data.S3_BUCKET).toBe("urticketbuddy-media");
      expect(parsed.data.CDN_BASE_URL).toBe("http://localhost:3000/media");
      expect(parsed.data.ELASTICSEARCH_NODE).toBe("http://localhost:9200");
      expect(parsed.data.ELASTICSEARCH_INDEX_ALIAS).toBe("events");
      expect(parsed.data.SEARCH_CB_FAILURE_THRESHOLD).toBe(3);
      expect(parsed.data.SEARCH_CB_COOLDOWN_MS).toBe(30000);
      expect(parsed.data.OTEL_ENABLED).toBe(false);
      expect(parsed.data.OTEL_EXPORTER_OTLP_ENDPOINT).toBe(
        "http://127.0.0.1:4318",
      );
      expect(parsed.data.OTEL_SERVICE_NAMESPACE).toBe("urticketbuddy");
      expect(parsed.data.OTEL_TRACES_SAMPLER_ARG).toBe(1);
      expect(parsed.data.LOG_JSON).toBe(false);
    }
  });

  it("should parse string boolean and sampler bounds for OpenTelemetry config [UTB-37]", () => {
    const disabled = envSchema.safeParse({
      OTEL_ENABLED: "false",
      LOG_JSON: "false",
      OTEL_TRACES_SAMPLER_ARG: "0.25",
    });
    expect(disabled.success).toBe(true);
    if (disabled.success) {
      expect(disabled.data.OTEL_ENABLED).toBe(false);
      expect(disabled.data.LOG_JSON).toBe(false);
      expect(disabled.data.OTEL_TRACES_SAMPLER_ARG).toBe(0.25);
    }

    const enabled = envSchema.safeParse({
      OTEL_ENABLED: "true",
      LOG_JSON: "true",
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://lgtm:4318",
      OTEL_SERVICE_NAME: "urticketbuddy-api",
    });
    expect(enabled.success).toBe(true);
    if (enabled.success) {
      expect(enabled.data.OTEL_ENABLED).toBe(true);
      expect(enabled.data.LOG_JSON).toBe(true);
      expect(enabled.data.OTEL_EXPORTER_OTLP_ENDPOINT).toBe("http://lgtm:4318");
      expect(enabled.data.OTEL_SERVICE_NAME).toBe("urticketbuddy-api");
    }

    const outOfRange = envSchema.safeParse({
      OTEL_TRACES_SAMPLER_ARG: "1.5",
    });
    expect(outOfRange.success).toBe(false);
  });

  it("should parse POSTGRES_SSL and S3_FORCE_PATH_STYLE booleans accurately and reject dev secrets in production", () => {
    const sslFalse = envSchema.safeParse({
      POSTGRES_SSL: "false",
      S3_FORCE_PATH_STYLE: "false",
    });
    expect(sslFalse.success).toBe(true);
    if (sslFalse.success) {
      expect(sslFalse.data.POSTGRES_SSL).toBe(false);
      expect(sslFalse.data.S3_FORCE_PATH_STYLE).toBe(false);
    }

    const insecureProd = envSchema.safeParse({
      NODE_ENV: "production",
      MASTER_TICKET_SECRET: "unique-prod-master-ticket-secret-32chars!",
    });
    expect(insecureProd.success).toBe(false);

    const secureProd = envSchema.safeParse({
      NODE_ENV: "production",
      MASTER_TICKET_SECRET: "unique-prod-master-ticket-secret-32chars!",
      JWT_SECRET: "unique-prod-jwt-secret-min-16-chars",
      JWT_REFRESH_SECRET: "unique-prod-jwt-refresh-secret-min-16",
    });
    expect(secureProd.success).toBe(true);
  });

  it("should load environment variables", () => {
    const env = loadEnv();
    expect(env).toBeDefined();
    expect(typeof env.API_PORT).toBe("number");
  });
});
