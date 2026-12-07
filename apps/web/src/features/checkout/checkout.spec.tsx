import React from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { ErrorCode, OrderStatus } from "@urticketbuddy/contracts";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { ToastProvider } from "@/components/ui";
import { useSeatHoldCartStore } from "@/features/seat-map/seatMapReducer";
import { CheckoutPage } from "./CheckoutPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;
const EVENT_ID = "00000000-0000-4000-8000-000000000777";

function renderCheckout() {
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[`/checkout/${EVENT_ID}`]}>
          <Routes>
            <Route path="/checkout/:eventId" element={<CheckoutPage />} />
            <Route path="/events/:eventId" element={<div>Seat Map Page</div>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("CheckoutPage (UTB-28)", () => {
  beforeEach(() => {
    useSeatHoldCartStore.getState().setCart({
      eventId: EVENT_ID,
      eventTitle: "Arena Finals",
      seatIds: ["FLOOR-A-A-1", "FLOOR-A-A-2"],
      unitPriceMinor: 5000,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
  });

  it("reuses the same Idempotency-Key across retry and completes checkout", async () => {
    const user = userEvent.setup();
    const seenKeys: string[] = [];
    let attempt = 0;

    server.use(
      http.post(apiUrl(API_ENDPOINTS.orders.checkout), ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get("Idempotency-Key") ?? "");
        if (attempt === 1) {
          return HttpResponse.json(
            {
              error: {
                code: ErrorCode.INTERNAL_SERVER_ERROR,
                message: "Transient gateway error",
                requestId: "req-1",
              },
            },
            { status: 500 },
          );
        }
        return HttpResponse.json(
          {
            id: "00000000-0000-4000-8000-000000000999",
            userId: "u-1",
            eventId: EVENT_ID,
            totalAmount: 10000,
            currency: "PKR",
            status: OrderStatus.COMPLETED,
            createdAt: "2026-12-07T00:00:00.000Z",
            updatedAt: "2026-12-07T00:00:00.000Z",
          },
          { status: 201 },
        );
      }),
    );

    renderCheckout();
    await user.click(screen.getByRole("button", { name: /pay/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /transient gateway error/i,
    );

    await user.click(screen.getByRole("button", { name: /pay/i }));
    expect(
      await screen.findByText(/tickets issued successfully/i),
    ).toBeInTheDocument();
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });

  it("redirects back to seat map when backend returns HOLD_EXPIRED", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(apiUrl(API_ENDPOINTS.orders.checkout), () =>
        HttpResponse.json(
          {
            error: {
              code: ErrorCode.HOLD_EXPIRED,
              message: "Hold expired",
              requestId: "req-exp",
            },
          },
          { status: 409 },
        ),
      ),
    );

    renderCheckout();
    await user.click(screen.getByRole("button", { name: /pay/i }));

    await waitFor(() => {
      expect(screen.getByText("Seat Map Page")).toBeInTheDocument();
    });
  });
});
