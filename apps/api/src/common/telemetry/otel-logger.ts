import { ConsoleLogger } from "@nestjs/common";
import { context, trace } from "@opentelemetry/api";
import { logs, SeverityNumber } from "@opentelemetry/api-logs";

const SENSITIVE_FIELD_NAMES = new Set([
  "password",
  "passwordhash",
  "accesstoken",
  "refreshtoken",
  "authorization",
  "cookie",
  "token",
  "qrtoken",
  "qrpayload",
  "secret",
  "clientsecret",
  "mastersecret",
  "masterticketsecret",
  "hmac",
  "seed",
  "key",
]);

const SENSITIVE_JSON_PATTERN =
  /"(password|passwordHash|accessToken|refreshToken|authorization|cookie|token|qrToken|qrPayload|secret|clientSecret|masterSecret|masterTicketSecret|hmac|seed|key)"\s*:\s*"[^"]*"/gi;

const BEARER_TOKEN_PATTERN = /Bearer\s+[A-Za-z0-9._~+/-]+=*/gi;

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_FIELD_NAMES.has(key.toLowerCase().replace(/[-_]/g, ""));
}

export function sanitizeLogString(input: string): string {
  return input
    .replace(BEARER_TOKEN_PATTERN, "Bearer [REDACTED]")
    .replace(SENSITIVE_JSON_PATTERN, '"$1":"[REDACTED]"');
}

export function redactTelemetryData<T>(value: T): T {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return sanitizeLogString(value) as unknown as T;
  }

  if (typeof value !== "object") {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((entry) => redactTelemetryData(entry)) as unknown as T;
  }

  if (value instanceof Date || value instanceof RegExp) {
    return value;
  }

  if (value instanceof Error) {
    const sanitizedError = new Error(sanitizeLogString(value.message));
    sanitizedError.name = value.name;
    if (value.stack) {
      sanitizedError.stack = sanitizeLogString(value.stack);
    }
    return sanitizedError as unknown as T;
  }

  const redacted: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (isSensitiveKey(k)) {
      redacted[k] = "[REDACTED]";
    } else {
      redacted[k] = redactTelemetryData(v);
    }
  }
  return redacted as T;
}

function serializeLogPart(part: unknown): string {
  if (typeof part === "string") {
    return part;
  }
  if (part instanceof Error) {
    return part.stack
      ? `${part.name}: ${part.message}\n${part.stack}`
      : `${part.name}: ${part.message}`;
  }
  try {
    return JSON.stringify(part);
  } catch {
    return String(part);
  }
}

export interface OtelNestLoggerOptions {
  json: boolean;
  otelEnabled: boolean;
}

export class OtelNestLogger extends ConsoleLogger {
  private readonly otelEnabled: boolean;

  constructor(
    private readonly serviceName: string,
    options: OtelNestLoggerOptions,
  ) {
    super(serviceName, { json: options.json });
    this.otelEnabled = options.otelEnabled;
  }

  override log(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.log(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.INFO, "INFO", safeMessage, safeParams);
  }

  override error(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.error(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.ERROR, "ERROR", safeMessage, safeParams);
  }

  override warn(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.warn(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.WARN, "WARN", safeMessage, safeParams);
  }

  override debug(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.debug(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.DEBUG, "DEBUG", safeMessage, safeParams);
  }

  override verbose(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.verbose(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.TRACE, "TRACE", safeMessage, safeParams);
  }

  override fatal(message: unknown, ...optionalParams: unknown[]): void {
    const safeMessage = redactTelemetryData(message);
    const safeParams = optionalParams.map((p) => redactTelemetryData(p));
    super.fatal(safeMessage, ...safeParams);
    this.emitOtelRecord(SeverityNumber.FATAL, "FATAL", safeMessage, safeParams);
  }

  private emitOtelRecord(
    severityNumber: SeverityNumber,
    severityText: string,
    safeMessage: unknown,
    safeParams: unknown[],
  ): void {
    if (!this.otelEnabled) {
      return;
    }

    try {
      let nestContext = this.serviceName;
      let extraParams = safeParams;

      if (
        safeParams.length > 0 &&
        typeof safeParams[safeParams.length - 1] === "string"
      ) {
        nestContext = safeParams[safeParams.length - 1] as string;
        extraParams = safeParams.slice(0, -1);
      }

      const parts = [serializeLogPart(safeMessage)];
      for (const extra of extraParams) {
        parts.push(serializeLogPart(extra));
      }
      const body = sanitizeLogString(parts.join(" "));

      const activeContext = context.active();
      const spanContext = trace.getSpan(activeContext)?.spanContext();
      const attributes: Record<string, string> = {
        "service.name": this.serviceName,
        "nestjs.context": nestContext,
      };
      if (spanContext) {
        attributes["trace_id"] = spanContext.traceId;
        attributes["span_id"] = spanContext.spanId;
      }

      logs.getLogger(this.serviceName).emit({
        severityNumber,
        severityText,
        body,
        attributes,
        context: activeContext,
      });
    } catch {
      // Fail open: telemetry transport errors must never disrupt request handling
    }
  }
}
