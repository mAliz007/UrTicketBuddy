import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { ErrorCode, ScanResult, TicketStatus } from "@urticketbuddy/contracts";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { computeQrWindow, computeServerQrWindow } from "./qrWindow";
import { DynamicQrCard } from "./DynamicQrCard";
import { WalletPage } from "./WalletPage";
import { GateScannerPage } from "@/features/gate/GateScannerPage";

const apiUrl = (path: string) =>
  `${env.VITE_API_BASE_URL.replace(/\/+$/, "")}${path}`;

describe("Wallet QR window & GateScannerPage (UTB-14 web)", () => {
  it("aligns QR window index and countdown to 30-second boundaries", () => {
    // 1_700_000_010_000 ms => 1_700_000_010 s => 1_700_000_010 % 30 = 0 => 30s left
    const exactBoundary = computeQrWindow(1_700_000_010_000, 30);
    expect(exactBoundary.secondsRemaining).toBe(30);
    expect(exactBoundary.progressPercent).toBe(100);

    const midWindow = computeQrWindow(1_700_000_025_000, 30);
    expect(midWindow.windowIndex).toBe(exactBoundary.windowIndex);
    expect(midWindow.secondsRemaining).toBe(15);

    const nextWindow = computeQrWindow(1_700_000_040_000, 30);
    expect(nextWindow.windowIndex).toBe(exactBoundary.windowIndex + 1);
  });

  it("anchors computeServerQrWindow to backend expiresAt and compensates for client clock drift", () => {
    const serverNowMs = Date.parse("2026-12-14T12:00:12.000Z");
    const expiresAt = "2026-12-14T12:00:30.000Z";
    // Simulate a device clock running 5 minutes (+300,000 ms) ahead of the server
    const skewedClientNowMs = serverNowMs + 300_000;
    const serverClockOffsetMs = serverNowMs - skewedClientNowMs;

    const state = computeServerQrWindow({
      expiresAt,
      windowSeconds: 30,
      nowMs: skewedClientNowMs,
      serverClockOffsetMs,
    });

    expect(state.remainingMs).toBe(18_000);
    expect(state.secondsRemaining).toBe(18);
  });

  it("renders DynamicQrCard countdown from backend expiresAt + Date header", async () => {
    const ticketId = "00000000-0000-4000-8000-000000000555";
    const serverDate = "Mon, 14 Dec 2026 12:00:10 GMT";
    const serverExpiresAt = "2026-12-14T12:00:30.000Z";

    server.use(
      http.get(apiUrl(API_ENDPOINTS.tickets.dynamicQr(ticketId)), () =>
        HttpResponse.json(
          {
            ticketId,
            token: "signed-backend-qr-token",
            expiresAt: serverExpiresAt,
            windowSeconds: 30,
          },
          {
            headers: {
              Date: serverDate,
            },
          },
        ),
      ),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <DynamicQrCard ticketId={ticketId} />
      </QueryClientProvider>,
    );

    expect(
      await screen.findByLabelText(`Dynamic entry QR for ticket ${ticketId}`),
    ).toBeInTheDocument();
    expect(screen.getByText(/^(19|20)s$/)).toBeInTheDocument();
  });

  it("automatically refreshes WalletPage ticket status when backend reports ticket CHECKED_IN on QR refresh", async () => {
    const user = userEvent.setup();
    const ticketId = "00000000-0000-4000-8000-000000000556";
    let currentTicketStatus = TicketStatus.ISSUED;

    server.use(
      http.get(apiUrl(API_ENDPOINTS.tickets.myTickets), () =>
        HttpResponse.json([
          {
            id: ticketId,
            eventId: "00000000-0000-4000-8000-000000000101",
            eventSeatId: "00000000-0000-4000-8000-000000000222",
            orderId: "00000000-0000-4000-8000-000000000444",
            ownerId: "u-1",
            status: currentTicketStatus,
            seedVersion: 1,
            faceValueMinor: 10000,
            createdAt: "2026-12-07T00:00:00.000Z",
            updatedAt: "2026-12-07T00:00:00.000Z",
          },
        ]),
      ),
      http.get(apiUrl(API_ENDPOINTS.tickets.dynamicQr(ticketId)), () => {
        // Simulate ticket having just been scanned at the turnstile on the backend
        currentTicketStatus = TicketStatus.CHECKED_IN;
        return HttpResponse.json(
          {
            error: {
              code: ErrorCode.TICKET_ALREADY_USED,
              message: "Ticket cannot generate QR token in CHECKED_IN status",
            },
          },
          { status: 400 },
        );
      }),
    );

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <WalletPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const showQrBtn = await screen.findByRole("button", {
      name: /show dynamic qr/i,
    });
    await user.click(showQrBtn);

    await waitFor(() => {
      expect(screen.getAllByText("CHECKED_IN").length).toBeGreaterThan(0);
    });
    expect(
      screen.queryByRole("button", { name: /show dynamic qr/i }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [ScanResult.VALID, "VALID ENTRY", "Ticket valid for entry"],
    [ScanResult.USED, "ALREADY USED", "Ticket already checked in"],
    [ScanResult.INVALID, "INVALID TICKET", "Invalid QR signature"],
    [ScanResult.EXPIRED, "QR EXPIRED", "QR window expired"],
  ])(
    "renders %s result state via manual token fallback",
    async (result, badgeText, message) => {
      const user = userEvent.setup();
      server.use(
        http.post(apiUrl(API_ENDPOINTS.gate.scan), () =>
          HttpResponse.json({
            eventId: "00000000-0000-4000-8000-000000000101",
            result,
            scannedAt: "2026-12-07T00:00:00.000Z",
            message,
            seatId: "FLOOR-A-A-1",
          }),
        ),
      );

      render(
        <QueryClientProvider client={queryClient}>
          <GateScannerPage />
        </QueryClientProvider>,
      );

      await user.type(screen.getByLabelText(/qr token/i), "sample-token-123");
      await user.click(
        screen.getByRole("button", { name: /verify & check in/i }),
      );

      expect(await screen.findByText(badgeText)).toBeInTheDocument();
      expect(screen.getByText(message)).toBeInTheDocument();
    },
  );
});
