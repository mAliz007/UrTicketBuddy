import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import { http, HttpResponse } from "msw";
import { ScanResult } from "@urticketbuddy/contracts";
import { queryClient } from "@/lib/query";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { env } from "@/lib/env";
import { server } from "@/mocks/server";
import { computeQrWindow } from "./qrWindow";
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
