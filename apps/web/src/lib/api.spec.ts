import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { ErrorCode } from "@urticketbuddy/contracts";
import { server } from "@/mocks/server";
import { ApiError, api, configureApiClient, resetApiClientConfig } from "./api";
import { API_ENDPOINTS } from "./endpoints";
import { env } from "./env";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("api client", () => {
  afterEach(() => {
    resetApiClientConfig();
  });

  it("parses the backend ErrorEnvelope into ApiError", async () => {
    server.use(
      http.get(apiUrl("/events/missing"), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.NOT_FOUND,
              message: "Event not found",
              details: { eventId: "missing" },
              requestId: "req-123",
            },
          },
          { status: 404 },
        ),
      ),
    );

    await expect(api.get("/events/missing")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      code: ErrorCode.NOT_FOUND,
      message: "Event not found",
      details: { eventId: "missing" },
      requestId: "req-123",
    });
  });

  it("refreshes once via cookie on 401 and retries the original request", async () => {
    let attempts = 0;
    let refreshCalls = 0;

    server.use(
      http.get(apiUrl("/protected/resource"), () => {
        attempts += 1;
        if (attempts === 1) {
          return HttpResponse.json(
            {
              error: {
                code: ErrorCode.UNAUTHORIZED,
                message: "Token expired",
              },
            },
            { status: 401 },
          );
        }
        return HttpResponse.json({ ok: true });
      }),
      http.post(apiUrl(API_ENDPOINTS.auth.refresh), () => {
        refreshCalls += 1;
        // Cookie-only refresh returns 204 without token in body.
        return new HttpResponse(null, { status: 204 });
      }),
    );

    const result = await api.get<{ ok: boolean }>("/protected/resource");
    expect(result).toEqual({ ok: true });
    expect(attempts).toBe(2);
    expect(refreshCalls).toBe(1);
  });

  it("calls onUnauthorized and throws ApiError when refresh fails", async () => {
    const onUnauthorized = vi.fn();
    configureApiClient({ onUnauthorized });

    server.use(
      http.get(apiUrl("/protected/fail"), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.UNAUTHORIZED,
              message: "Unauthorized",
            },
          },
          { status: 401 },
        ),
      ),
      http.post(apiUrl(API_ENDPOINTS.auth.refresh), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.INVALID_REFRESH_TOKEN,
              message: "Refresh expired",
            },
          },
          { status: 401 },
        ),
      ),
    );

    await expect(api.get("/protected/fail")).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("sends Idempotency-Key and CSRF hook headers", async () => {
    let capturedIdempotency: string | null = null;
    let capturedCsrf: string | null = null;

    configureApiClient({
      getCsrfHeaders: () => ({ "X-CSRF-Token": "csrf-abc" }),
    });

    server.use(
      http.post(apiUrl(API_ENDPOINTS.orders.checkout), ({ request }) => {
        capturedIdempotency = request.headers.get("Idempotency-Key");
        capturedCsrf = request.headers.get("X-CSRF-Token");
        return HttpResponse.json({ orderId: "ord-1" }, { status: 201 });
      }),
    );

    const res = await api.post<{ orderId: string }>(
      API_ENDPOINTS.orders.checkout,
      { eventId: "evt-1" },
      { idempotencyKey: "idem-key-1" },
    );
    expect(res.orderId).toBe("ord-1");
    expect(capturedIdempotency).toBe("idem-key-1");
    expect(capturedCsrf).toBe("csrf-abc");
  });
});
