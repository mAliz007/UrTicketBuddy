import {
  ErrorCode,
  ErrorEnvelopeSchema,
  type ErrorEnvelope,
} from "@urticketbuddy/contracts";
import { API_ENDPOINTS } from "./endpoints";
import { env } from "./env";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode | string;
  public readonly details?: unknown;
  public readonly requestId?: string;

  constructor(params: {
    status: number;
    code: ErrorCode | string;
    message: string;
    details?: unknown;
    requestId?: string;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

export interface ApiClientConfig {
  baseUrl?: string;
  getAccessToken?: () => string | null;
  setAccessToken?: (token: string | null) => void;
  /**
   * Hook point for UTB-33 CSRF protection on cookie-authenticated requests (e.g. /auth/refresh).
   */
  getCsrfHeaders?: () => Record<string, string>;
  onUnauthorized?: () => void;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  idempotencyKey?: string;
  skipAuthRefresh?: boolean;
  onResponseHeaders?: (headers: Headers) => void;
}

const defaultConfig: ApiClientConfig = {
  baseUrl: env.VITE_API_BASE_URL,
  getAccessToken: () => null,
  setAccessToken: () => undefined,
  getCsrfHeaders: () => ({}),
  onUnauthorized: () => undefined,
};

let activeConfig: ApiClientConfig = { ...defaultConfig };
let inflightRefresh: Promise<boolean> | null = null;

export function configureApiClient(config: Partial<ApiClientConfig>): void {
  activeConfig = { ...activeConfig, ...config };
}

export function resetApiClientConfig(): void {
  activeConfig = { ...defaultConfig };
  inflightRefresh = null;
}

function buildUrl(path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  const base = (activeConfig.baseUrl ?? env.VITE_API_BASE_URL).replace(
    /\/+$/,
    "",
  );
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  let rawBody: unknown = null;
  try {
    const text = await response.text();
    rawBody = text ? JSON.parse(text) : null;
  } catch {
    rawBody = null;
  }

  const parsed = ErrorEnvelopeSchema.safeParse(rawBody);
  if (parsed.success) {
    const envelope: ErrorEnvelope = parsed.data;
    return new ApiError({
      status: response.status,
      code: envelope.error.code,
      message: envelope.error.message,
      details: envelope.error.details,
      requestId: envelope.error.requestId,
    });
  }

  return new ApiError({
    status: response.status,
    code:
      response.status === 401
        ? ErrorCode.UNAUTHORIZED
        : ErrorCode.INTERNAL_SERVER_ERROR,
    message: response.statusText || "Request failed",
    details: rawBody ?? undefined,
  });
}

async function refreshSessionOnce(): Promise<boolean> {
  if (inflightRefresh) {
    return inflightRefresh;
  }

  inflightRefresh = (async () => {
    try {
      const csrfHeaders = activeConfig.getCsrfHeaders?.() ?? {};
      const response = await fetch(buildUrl(API_ENDPOINTS.auth.refresh), {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...csrfHeaders,
        },
      });

      if (!response.ok) {
        activeConfig.setAccessToken?.(null);
        activeConfig.onUnauthorized?.();
        return false;
      }

      // Cookie-only refresh (UTB-33): do not require a token in the JSON body.
      // If the server optionally returns accessToken during transition, store it in memory.
      try {
        const text = await response.text();
        if (text) {
          const data = JSON.parse(text) as { accessToken?: unknown };
          if (typeof data.accessToken === "string" && data.accessToken) {
            activeConfig.setAccessToken?.(data.accessToken);
          }
        }
      } catch {
        // Empty or non-JSON body is valid for cookie-only refresh.
      }

      return true;
    } catch {
      activeConfig.setAccessToken?.(null);
      activeConfig.onUnauthorized?.();
      return false;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    body,
    headers,
    idempotencyKey,
    skipAuthRefresh,
    onResponseHeaders,
    ...rest
  } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }
  const token = activeConfig.getAccessToken?.();
  if (token && !requestHeaders.has("Authorization")) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }
  if (idempotencyKey) {
    requestHeaders.set("Idempotency-Key", idempotencyKey);
  }
  const csrfHeaders = activeConfig.getCsrfHeaders?.() ?? {};
  for (const [key, value] of Object.entries(csrfHeaders)) {
    if (!requestHeaders.has(key)) {
      requestHeaders.set(key, value);
    }
  }

  const execute = () =>
    fetch(buildUrl(path), {
      ...rest,
      credentials: "include",
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let response = await execute();

  if (
    response.status === 401 &&
    !skipAuthRefresh &&
    path !== API_ENDPOINTS.auth.refresh
  ) {
    const refreshed = await refreshSessionOnce();
    if (refreshed) {
      const updatedToken = activeConfig.getAccessToken?.();
      if (updatedToken) {
        requestHeaders.set("Authorization", `Bearer ${updatedToken}`);
      } else {
        requestHeaders.delete("Authorization");
      }
      response = await execute();
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  onResponseHeaders?.(response.headers);

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

export const api = {
  get: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: ApiRequestOptions) =>
    apiRequest<T>(path, { ...options, method: "DELETE" }),
};
