import React, { lazy, Suspense, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { SectionConfig } from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { formatMoney } from "@/lib/format";
import { Badge, Button, Input, Select, Skeleton } from "@/components/ui";
import {
  buildVenueLayoutFromDocument,
  commitBuilderChange,
  createBuilderHistory,
  createDefaultArcSection,
  createDefaultGridSection,
  createDefaultTableSection,
  exportBuilderJson,
  generateBuilderSeats,
  importBuilderJson,
  redoBuilder,
  undoBuilder,
} from "./builderStore";

const VenueBuilderCanvas = lazy(() => import("./VenueBuilderCanvas"));

export function VenueBuilderPage() {
  const [history, setHistory] = useState(() => createBuilderHistory());
  const doc = history.present;
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    doc.sections[0]?.id ?? null,
  );
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [jsonDrawerOpen, setJsonDrawerOpen] = useState(false);
  const [jsonBuffer, setJsonBuffer] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [validationDetails, setValidationDetails] = useState<string | null>(
    null,
  );

  const seats = useMemo(() => generateBuilderSeats(doc), [doc]);
  const selectedSection =
    doc.sections.find((s) => s.id === selectedSectionId) ?? null;

  const updateDoc = (updater: (prev: typeof doc) => typeof doc) => {
    setHistory((prev) => commitBuilderChange(prev, updater(prev.present)));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const layout = buildVenueLayoutFromDocument(doc);
      if (doc.venueId) {
        return api.put<{ id?: string; version?: number }>(
          API_ENDPOINTS.venues.updateLayout(doc.venueId),
          { layout },
        );
      }
      return api.post<{ id: string }>(API_ENDPOINTS.venues.create, {
        name: doc.name,
        layout,
      });
    },
    onSuccess: (res) => {
      setValidationDetails(null);
      setSaveMessage("Draft saved");
      if ("id" in res && typeof res.id === "string" && !doc.venueId) {
        updateDoc((prev) => ({ ...prev, venueId: res.id }));
      }
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 422) {
        setValidationDetails(
          `${err.message}${err.details ? `: ${JSON.stringify(err.details)}` : ""}`,
        );
      } else {
        setValidationDetails(
          err instanceof Error ? err.message : "Failed to save draft",
        );
      }
    },
  });

  const handleAddSection = (kind: "grid" | "arc" | "table") => {
    const nextIdx = doc.sections.length + 1;
    const section: SectionConfig =
      kind === "grid"
        ? createDefaultGridSection(nextIdx)
        : kind === "arc"
          ? createDefaultArcSection(nextIdx)
          : createDefaultTableSection(nextIdx);
    updateDoc((prev) => ({
      ...prev,
      sections: [...prev.sections, section],
    }));
    setSelectedSectionId(section.id);
  };

  const handleAddObstruction = () => {
    const idx = doc.obstructions.length + 1;
    updateDoc((prev) => ({
      ...prev,
      obstructions: [
        ...prev.obstructions,
        {
          id: `OBS-${idx}`,
          name: `Pillar ${idx}`,
          points: [
            { x: 340 + idx * 20, y: 200 },
            { x: 380 + idx * 20, y: 200 },
            { x: 380 + idx * 20, y: 240 },
            { x: 340 + idx * 20, y: 240 },
          ],
        },
      ],
    }));
  };

  const updateSelectedSection = (patch: Partial<SectionConfig>) => {
    if (!selectedSectionId) return;
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === selectedSectionId ? ({ ...s, ...patch } as SectionConfig) : s,
      ),
    }));
  };

  const handleToggleSeat = (seatId: string) => {
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      if (next.has(seatId)) next.delete(seatId);
      else next.add(seatId);
      return next;
    });
  };

  const handleAssignTierToSelectedSeats = (tierId: string) => {
    if (selectedSeatIds.size === 0) return;
    updateDoc((prev) => {
      const overrides = { ...prev.seatTierOverrides };
      for (const seatId of selectedSeatIds) {
        overrides[seatId] = tierId;
      }
      return { ...prev, seatTierOverrides: overrides };
    });
  };

  const handleOpenExport = () => {
    setJsonError(null);
    setJsonBuffer(exportBuilderJson(doc));
    setJsonDrawerOpen(true);
  };

  const handleImportJson = () => {
    try {
      const imported = importBuilderJson(jsonBuffer);
      updateDoc(() => imported);
      setSelectedSectionId(imported.sections[0]?.id ?? null);
      setJsonError(null);
      setJsonDrawerOpen(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid layout JSON");
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content">
            Parametric Venue Builder
          </h1>
          <p className="text-sm text-content-muted">
            Design seating layouts with Grid, Arc, Table Cluster, and
            obstruction primitives powered by{" "}
            <code>@urticketbuddy/venue-engine</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={history.past.length === 0}
            onClick={() => setHistory((h) => undoBuilder(h))}
          >
            Undo
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={history.future.length === 0}
            onClick={() => setHistory((h) => redoBuilder(h))}
          >
            Redo
          </Button>
          <Button variant="secondary" size="sm" onClick={handleOpenExport}>
            JSON Import / Export
          </Button>
          <Button
            size="sm"
            loading={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            Save Draft
          </Button>
        </div>
      </header>

      {saveMessage && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-500">
          {saveMessage}
        </div>
      )}
      {validationDetails && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs text-red-500"
        >
          {validationDetails}
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface-elevated p-3">
        <Input
          label="Venue name"
          value={doc.name}
          onChange={(e) =>
            updateDoc((prev) => ({ ...prev, name: e.target.value }))
          }
          className="max-w-xs"
        />
        <div className="flex flex-wrap items-end gap-2 pt-5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleAddSection("grid")}
          >
            + Grid
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleAddSection("arc")}
          >
            + Arc
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleAddSection("table")}
          >
            + Table Cluster
          </Button>
          <Button size="sm" variant="secondary" onClick={handleAddObstruction}>
            + Obstruction
          </Button>
        </div>
      </div>

      {/* Main 3-column builder workspace */}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Suspense
            fallback={<Skeleton className="h-[540px] w-full rounded-2xl" />}
          >
            <VenueBuilderCanvas
              doc={doc}
              seats={seats}
              selectedSectionId={selectedSectionId}
              selectedSeatIds={selectedSeatIds}
              onSelectSection={setSelectedSectionId}
              onToggleSeat={handleToggleSeat}
            />
          </Suspense>

          {/* Seat state legend */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface-elevated px-4 py-3 text-xs">
            <span className="font-semibold text-content">Legend:</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-available" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-held" />
              Held
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-sold" />
              Sold
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-seat-disabled" />
              Disabled / Obstructed
            </span>
          </div>
        </div>

        {/* Property & Tier Panels */}
        <aside className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
            <h2 className="text-sm font-semibold text-content">
              Sections ({doc.sections.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {doc.sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setSelectedSectionId(section.id)}
                  className={`focus-ring rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    section.id === selectedSectionId
                      ? "border-brand-500 bg-brand-600 text-white"
                      : "border-border bg-surface text-content hover:bg-surface-muted"
                  }`}
                >
                  {section.name ?? section.id} ({section.type})
                </button>
              ))}
            </div>

            {selectedSection && (
              <div className="space-y-2 border-t border-border pt-3">
                <Input
                  label="Section Name"
                  value={selectedSection.name ?? selectedSection.id}
                  onChange={(e) =>
                    updateSelectedSection({ name: e.target.value })
                  }
                />
                {selectedSection.type === "grid" && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Rows"
                      type="number"
                      min={1}
                      value={selectedSection.rows}
                      onChange={(e) =>
                        updateSelectedSection({
                          rows: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                    <Input
                      label="Columns"
                      type="number"
                      min={1}
                      value={selectedSection.columns}
                      onChange={(e) =>
                        updateSelectedSection({
                          columns: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                  </div>
                )}
                {selectedSection.type === "arc" && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Rows"
                      type="number"
                      min={1}
                      value={selectedSection.rows}
                      onChange={(e) =>
                        updateSelectedSection({
                          rows: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                    <Input
                      label="Inner Radius"
                      type="number"
                      min={40}
                      value={selectedSection.rInner}
                      onChange={(e) =>
                        updateSelectedSection({
                          rInner: Math.max(40, Number(e.target.value) || 40),
                        })
                      }
                    />
                  </div>
                )}
                {selectedSection.type === "table" && (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      label="Seats"
                      type="number"
                      min={2}
                      value={selectedSection.seatCount}
                      onChange={(e) =>
                        updateSelectedSection({
                          seatCount: Math.max(2, Number(e.target.value) || 2),
                        })
                      }
                    />
                    <Input
                      label="Table Radius"
                      type="number"
                      min={16}
                      value={selectedSection.tableRadius}
                      onChange={(e) =>
                        updateSelectedSection({
                          tableRadius: Math.max(
                            16,
                            Number(e.target.value) || 16,
                          ),
                        })
                      }
                    />
                  </div>
                )}
                <Select
                  label="Section Pricing Tier"
                  value={selectedSection.tierId ?? doc.tiers[0]?.id ?? ""}
                  onChange={(e) =>
                    updateSelectedSection({ tierId: e.target.value })
                  }
                  options={doc.tiers.map((t) => ({
                    value: t.id,
                    label: `${t.name} (${formatMoney(t.priceMinor)})`,
                  }))}
                />
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-content">
                Pricing Tiers
              </h2>
              <Badge variant="neutral">{selectedSeatIds.size} selected</Badge>
            </div>
            <ul className="space-y-2 text-xs">
              {doc.tiers.map((tier) => (
                <li
                  key={tier.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-surface px-3 py-2"
                >
                  <span className="flex items-center gap-2 font-medium text-content">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: tier.color }}
                    />
                    {tier.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-content-muted">
                      {formatMoney(tier.priceMinor)}
                    </span>
                    {selectedSeatIds.size > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleAssignTierToSelectedSeats(tier.id)}
                      >
                        Apply
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      {jsonDrawerOpen && (
        <section className="space-y-3 rounded-2xl border border-border bg-surface-elevated p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-content">
              Layout JSON (schemaVersion: 1)
            </h2>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setJsonDrawerOpen(false)}
            >
              Close
            </Button>
          </div>
          <textarea
            aria-label="Layout JSON"
            rows={10}
            value={jsonBuffer}
            onChange={(e) => setJsonBuffer(e.target.value)}
            className="focus-ring w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs text-content"
          />
          {jsonError && (
            <p role="alert" className="text-xs text-red-500">
              {jsonError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={handleImportJson}>
              Import Layout JSON
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}

export default VenueBuilderPage;
