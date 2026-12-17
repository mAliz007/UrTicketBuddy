import React, { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import type { Point, SectionConfig } from "@urticketbuddy/contracts";
import { ApiError, api } from "@/lib/api";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { cn, formatMoney } from "@/lib/format";
import {
  Badge,
  Button,
  Input,
  Select,
  Skeleton,
  buttonClasses,
} from "@/components/ui";
import {
  VENUE_TEMPLATES,
  buildVenueLayoutFromDocument,
  commitBuilderChange,
  createBuilderHistory,
  createDefaultArcSection,
  createDefaultGridSection,
  createDefaultStage,
  createDefaultTableSection,
  exportBuilderJson,
  generateBuilderSeats,
  getNextSectionNumber,
  getNextStageNumber,
  importBuilderJson,
  redoBuilder,
  undoBuilder,
  type BuilderStage,
  type VenueTemplatePreset,
} from "./builderStore";

const VenueBuilderCanvas = lazy(() => import("./VenueBuilderCanvas"));

export function VenueBuilderPage() {
  const [history, setHistory] = useState(() => createBuilderHistory());
  const doc = history.present;
  const [location, setLocation] = useState("Lahore, Pakistan");
  const [copiedVenueId, setCopiedVenueId] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(
    doc.stages[0]?.id ?? null,
  );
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
  const selectedStage =
    doc.stages.find((st) => st.id === selectedStageId) ?? null;
  const selectedSection =
    doc.sections.find((s) => s.id === selectedSectionId) ?? null;

  const grossPotentialMinor = useMemo(() => {
    const tierMap = new Map(doc.tiers.map((t) => [t.id, t.priceMinor]));
    const fallback = doc.tiers[0]?.priceMinor ?? 0;
    let sum = 0;
    for (const s of seats) {
      if (s.state === "DISABLED") continue;
      const tierPrice = s.tierId ? tierMap.get(s.tierId) : undefined;
      sum += tierPrice ?? fallback;
    }
    return sum;
  }, [seats, doc.tiers]);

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
        location: location.trim() || "Lahore, Pakistan",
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
    const prefix = kind === "grid" ? "GRID" : kind === "arc" ? "ARC" : "TBL";
    const nextIdx = getNextSectionNumber(doc.sections, prefix);
    const existingArcCount = doc.sections.filter(
      (s) => s.type === "arc",
    ).length;
    const section: SectionConfig =
      kind === "grid"
        ? createDefaultGridSection(nextIdx)
        : kind === "arc"
          ? createDefaultArcSection(nextIdx, existingArcCount)
          : createDefaultTableSection(nextIdx);
    updateDoc((prev) => ({
      ...prev,
      sections: [...prev.sections, section],
    }));
    setSelectedSectionId(section.id);
  };

  const handleApplyTemplate = (preset: VenueTemplatePreset) => {
    const nextDoc = preset.create();
    updateDoc((prev) => ({
      ...nextDoc,
      venueId: prev.venueId,
    }));
    setSelectedStageId(nextDoc.stages[0]?.id ?? null);
    setSelectedSectionId(nextDoc.sections[0]?.id ?? null);
    setSelectedSeatIds(new Set());
    setSaveMessage(null);
    setValidationDetails(null);
  };

  const handleAddStage = () => {
    const nextIdx = getNextStageNumber(doc.stages);
    const stage = createDefaultStage(nextIdx);
    updateDoc((prev) => {
      const nextStages = [...prev.stages, stage];
      return {
        ...prev,
        stages: nextStages,
        stage: nextStages[0]
          ? { x: nextStages[0].x, y: nextStages[0].y }
          : prev.stage,
      };
    });
    setSelectedStageId(stage.id);
  };

  const updateSelectedStage = (patch: Partial<BuilderStage>) => {
    if (!selectedStageId) return;
    updateDoc((prev) => {
      const nextStages = prev.stages.map((st) =>
        st.id === selectedStageId ? { ...st, ...patch } : st,
      );
      return {
        ...prev,
        stages: nextStages,
        stage: nextStages[0]
          ? { x: nextStages[0].x, y: nextStages[0].y }
          : prev.stage,
      };
    });
  };

  const handleDeleteStage = (stageId: string) => {
    const nextSelected = doc.stages.find((st) => st.id !== stageId)?.id ?? null;
    updateDoc((prev) => {
      const remaining = prev.stages.filter((st) => st.id !== stageId);
      return {
        ...prev,
        stages: remaining,
        stage: remaining[0]
          ? { x: remaining[0].x, y: remaining[0].y }
          : prev.stage,
      };
    });
    setSelectedStageId(nextSelected);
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

  const handleMoveStage = (stageId: string, pos: Point) => {
    updateDoc((prev) => {
      const nextStages = prev.stages.map((st) =>
        st.id === stageId ? { ...st, x: pos.x, y: pos.y } : st,
      );
      return {
        ...prev,
        stages: nextStages,
        stage: nextStages[0]
          ? { x: nextStages[0].x, y: nextStages[0].y }
          : prev.stage,
      };
    });
  };

  const handleMoveSection = (sectionId: string, pos: Point) => {
    updateDoc((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => {
        if (s.id !== sectionId) return s;
        if (s.type === "grid") return { ...s, origin: pos };
        return { ...s, center: pos };
      }),
    }));
  };

  const handleDeleteSection = (sectionId: string) => {
    updateDoc((prev) => {
      const remaining = prev.sections.filter((s) => s.id !== sectionId);
      const nextPosOverrides = { ...prev.seatPositionOverrides };
      const nextTierOverrides = { ...prev.seatTierOverrides };
      for (const seat of seats) {
        if (seat.sectionId === sectionId) {
          delete nextPosOverrides[seat.id];
          delete nextTierOverrides[seat.id];
        }
      }
      return {
        ...prev,
        sections: remaining,
        seatPositionOverrides: nextPosOverrides,
        seatTierOverrides: nextTierOverrides,
        disabledSeatIds: prev.disabledSeatIds.filter(
          (id) => !id.startsWith(`${sectionId}-`),
        ),
      };
    });
    const nextSelected =
      doc.sections.find((s) => s.id !== sectionId)?.id ?? null;
    setSelectedSectionId(nextSelected);
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      for (const seat of seats) {
        if (seat.sectionId === sectionId) next.delete(seat.id);
      }
      return next;
    });
  };

  const handleMoveSeat = (seatId: string, pos: Point) => {
    updateDoc((prev) => ({
      ...prev,
      seatPositionOverrides: {
        ...prev.seatPositionOverrides,
        [seatId]: pos,
      },
    }));
  };

  const handleNudgeSelectedSeats = (dx: number, dy: number) => {
    if (selectedSeatIds.size === 0) return;
    const seatById = new Map(seats.map((s) => [s.id, s]));
    updateDoc((prev) => {
      const overrides = { ...prev.seatPositionOverrides };
      for (const seatId of selectedSeatIds) {
        const seat = seatById.get(seatId);
        if (!seat) continue;
        overrides[seatId] = {
          x: Math.round(seat.x + dx),
          y: Math.round(seat.y + dy),
        };
      }
      return { ...prev, seatPositionOverrides: overrides };
    });
  };

  const handleSetSelectedSeatsDisabled = (disabled: boolean) => {
    if (selectedSeatIds.size === 0) return;
    updateDoc((prev) => {
      const set = new Set(prev.disabledSeatIds);
      for (const seatId of selectedSeatIds) {
        if (disabled) set.add(seatId);
        else set.delete(seatId);
      }
      return { ...prev, disabledSeatIds: Array.from(set) };
    });
  };

  const handleResetSelectedSeatPositions = () => {
    if (selectedSeatIds.size === 0) return;
    updateDoc((prev) => {
      const overrides = { ...prev.seatPositionOverrides };
      for (const seatId of selectedSeatIds) {
        delete overrides[seatId];
      }
      return { ...prev, seatPositionOverrides: overrides };
    });
  };

  const handleMoveObstruction = (obsId: string, dx: number, dy: number) => {
    updateDoc((prev) => ({
      ...prev,
      obstructions: prev.obstructions.map((o) =>
        o.id === obsId
          ? {
              ...o,
              points: o.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
            }
          : o,
      ),
    }));
  };

  const handleDeleteObstruction = (obsId: string) => {
    updateDoc((prev) => ({
      ...prev,
      obstructions: prev.obstructions.filter((o) => o.id !== obsId),
    }));
  };

  const singleSelectedSeat = useMemo(() => {
    if (selectedSeatIds.size !== 1) return null;
    const [onlyId] = Array.from(selectedSeatIds);
    return seats.find((s) => s.id === onlyId) ?? null;
  }, [seats, selectedSeatIds]);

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
      setSelectedStageId(imported.stages[0]?.id ?? null);
      setSelectedSectionId(imported.sections[0]?.id ?? null);
      setJsonError(null);
      setJsonDrawerOpen(false);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : "Invalid layout JSON");
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Ink Drafting Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-ink-line bg-ink px-5 py-4 text-paper">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-label text-brand-400">
              Floorplan Studio
            </span>
            <Badge variant="warning">Draft</Badge>
          </div>
          <h1 className="heading-xl mt-1 text-xl text-paper sm:text-2xl">
            Parametric Venue Builder
          </h1>
          <p className="mt-0.5 text-xs text-paper-dim">
            Grid, Arc, Table Cluster, and obstruction primitives via{" "}
            <code>@urticketbuddy/venue-engine</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={history.past.length === 0}
            onClick={() => setHistory((h) => undoBuilder(h))}
            className="border border-ink-line text-paper hover:bg-paper/10"
          >
            Undo
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={history.future.length === 0}
            onClick={() => setHistory((h) => redoBuilder(h))}
            className="border border-ink-line text-paper hover:bg-paper/10"
          >
            Redo
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleOpenExport}
            className="border border-paper/70 text-paper hover:bg-paper hover:text-ink"
          >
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
        <div className="rounded-md border border-l-4 border-border border-l-emerald-500 bg-surface-elevated px-4 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {saveMessage}
        </div>
      )}
      {validationDetails && (
        <div
          role="alert"
          className="rounded-md border border-l-4 border-border border-l-red-500 bg-surface-elevated px-4 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
        >
          {validationDetails}
        </div>
      )}

      {doc.venueId && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-strong bg-surface-elevated px-4 py-3 text-xs"
        >
          <div className="space-y-0.5">
            <p className="label-mono">Saved Venue ID</p>
            <p className="font-mono font-bold text-content">{doc.venueId}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (navigator?.clipboard?.writeText) {
                  void navigator.clipboard.writeText(doc.venueId!).then(() => {
                    setCopiedVenueId(true);
                    window.setTimeout(() => setCopiedVenueId(false), 2000);
                  });
                }
              }}
            >
              {copiedVenueId ? "Copied!" : "Copy Venue ID"}
            </Button>
            <Link
              to={`/organizer/events?venueId=${encodeURIComponent(doc.venueId)}`}
              className={buttonClasses("primary", "sm")}
            >
              Create Event at This Venue
            </Link>
          </div>
        </div>
      )}

      {/* Generator Bar */}
      <div className="space-y-3 rounded-md border border-border bg-surface-elevated p-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
            <Input
              label="Venue name"
              value={doc.name}
              onChange={(e) =>
                updateDoc((prev) => ({ ...prev, name: e.target.value }))
              }
            />
            <Input
              label="City / Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Lahore, Pakistan"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleAddStage}>
              + Stage
            </Button>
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
            <Button
              size="sm"
              variant="secondary"
              onClick={handleAddObstruction}
            >
              + Obstruction
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="label-mono mr-1">Venue Templates:</span>
          {VENUE_TEMPLATES.map((preset) => (
            <Button
              key={preset.id}
              type="button"
              size="sm"
              variant="ghost"
              title={preset.description}
              onClick={() => handleApplyTemplate(preset)}
              className="border border-border bg-surface text-xs hover:border-content"
            >
              {preset.name}
            </Button>
          ))}
        </div>
      </div>

      {/* Main Builder Workspace */}
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0 space-y-4">
          <Suspense
            fallback={<Skeleton className="h-[540px] w-full rounded-md" />}
          >
            <VenueBuilderCanvas
              doc={doc}
              seats={seats}
              selectedStageId={selectedStageId}
              selectedSectionId={selectedSectionId}
              selectedSeatIds={selectedSeatIds}
              onSelectStage={setSelectedStageId}
              onSelectSection={setSelectedSectionId}
              onToggleSeat={handleToggleSeat}
              onMoveStage={handleMoveStage}
              onMoveSection={handleMoveSection}
              onMoveSeat={handleMoveSeat}
              onMoveObstruction={handleMoveObstruction}
            />
          </Suspense>

          <div className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-surface-elevated px-4 py-3 text-xs">
            <span className="label-mono">Seat States</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-available" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-held" />
              Held
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-sold" />
              Sold
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-seat-disabled" />
              Disabled / Obstructed
            </span>
          </div>
        </div>

        {/* Parametric Inspector & Tier Rail */}
        <aside className="space-y-4">
          {/* Live Capacity & Revenue Box */}
          <div className="grid grid-cols-2 overflow-hidden rounded-md border border-border-strong bg-surface-elevated">
            <div className="p-3.5">
              <p className="label-mono">Capacity</p>
              <p className="display-xl tabular mt-1 text-2xl text-content">
                {seats.length}
              </p>
            </div>
            <div className="border-l border-border-strong p-3.5">
              <p className="label-mono">If Sold Out</p>
              <p className="mt-1.5 font-display text-base font-extrabold text-content tabular">
                {formatMoney(grossPotentialMinor)}
              </p>
            </div>
          </div>

          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-content">
                Stages ({doc.stages.length})
              </h2>
              <Button size="sm" variant="secondary" onClick={handleAddStage}>
                + Stage
              </Button>
            </div>
            {doc.stages.length === 0 ? (
              <p className="text-xs text-content-muted">
                No stages placed. Click + Stage to add one.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {doc.stages.map((st) => {
                  const active = st.id === selectedStageId;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStageId(st.id)}
                      className={cn(
                        "focus-ring rounded-sm border px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                        active
                          ? "border-content bg-content text-surface"
                          : "border-border bg-surface text-content hover:border-content/50",
                      )}
                    >
                      {st.label || st.id}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedStage && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      label="Stage Label"
                      value={selectedStage.label}
                      onChange={(e) =>
                        updateSelectedStage({ label: e.target.value })
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteStage(selectedStage.id)}
                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    Delete
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Stage Width"
                    type="number"
                    min={40}
                    unit="px"
                    value={selectedStage.width}
                    onChange={(e) =>
                      updateSelectedStage({
                        width: Math.max(40, Number(e.target.value) || 40),
                      })
                    }
                  />
                  <Input
                    label="Stage Height"
                    type="number"
                    min={20}
                    unit="px"
                    value={selectedStage.height}
                    onChange={(e) =>
                      updateSelectedStage({
                        height: Math.max(20, Number(e.target.value) || 20),
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Stage X"
                    type="number"
                    unit="px"
                    value={selectedStage.x}
                    onChange={(e) =>
                      updateSelectedStage({
                        x: Number(e.target.value) || 0,
                      })
                    }
                  />
                  <Input
                    label="Stage Y"
                    type="number"
                    unit="px"
                    value={selectedStage.y}
                    onChange={(e) =>
                      updateSelectedStage({
                        y: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-4">
            <h2 className="font-display text-sm font-extrabold text-content">
              Sections ({doc.sections.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {doc.sections.map((section) => {
                const active = section.id === selectedSectionId;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => setSelectedSectionId(section.id)}
                    className={cn(
                      "focus-ring rounded-sm border px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                      active
                        ? "border-content bg-content text-surface"
                        : "border-border bg-surface text-content hover:border-content/50",
                    )}
                  >
                    {section.name ?? section.id} ({section.type})
                  </button>
                );
              })}
            </div>

            {selectedSection && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      label="Section Name"
                      value={selectedSection.name ?? selectedSection.id}
                      onChange={(e) =>
                        updateSelectedSection({ name: e.target.value })
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteSection(selectedSection.id)}
                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    Delete
                  </Button>
                </div>

                {/* Section Location (X / Y) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Location X"
                    type="number"
                    unit="px"
                    value={
                      selectedSection.type === "grid"
                        ? selectedSection.origin.x
                        : selectedSection.center.x
                    }
                    onChange={(e) => {
                      const x = Number(e.target.value) || 0;
                      const y =
                        selectedSection.type === "grid"
                          ? selectedSection.origin.y
                          : selectedSection.center.y;
                      handleMoveSection(selectedSection.id, { x, y });
                    }}
                  />
                  <Input
                    label="Location Y"
                    type="number"
                    unit="px"
                    value={
                      selectedSection.type === "grid"
                        ? selectedSection.origin.y
                        : selectedSection.center.y
                    }
                    onChange={(e) => {
                      const x =
                        selectedSection.type === "grid"
                          ? selectedSection.origin.x
                          : selectedSection.center.x;
                      const y = Number(e.target.value) || 0;
                      handleMoveSection(selectedSection.id, { x, y });
                    }}
                  />
                </div>

                {selectedSection.type === "grid" && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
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
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        label="Gap X"
                        type="number"
                        min={0}
                        unit="px"
                        value={selectedSection.gapX}
                        onChange={(e) =>
                          updateSelectedSection({
                            gapX: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                      <Input
                        label="Gap Y"
                        type="number"
                        min={0}
                        unit="px"
                        value={selectedSection.gapY}
                        onChange={(e) =>
                          updateSelectedSection({
                            gapY: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        label="Stagger"
                        type="number"
                        unit="px"
                        value={selectedSection.staggerOffset ?? 0}
                        onChange={(e) =>
                          updateSelectedSection({
                            staggerOffset: Number(e.target.value) || 0,
                          })
                        }
                      />
                      <Input
                        label="Aisle Width"
                        type="number"
                        min={0}
                        unit="px"
                        value={selectedSection.aisleWidth ?? 20}
                        onChange={(e) =>
                          updateSelectedSection({
                            aisleWidth: Math.max(
                              0,
                              Number(e.target.value) || 0,
                            ),
                          })
                        }
                      />
                    </div>
                  </>
                )}
                {selectedSection.type === "arc" && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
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
                        unit="px"
                        value={selectedSection.rInner}
                        onChange={(e) =>
                          updateSelectedSection({
                            rInner: Math.max(40, Number(e.target.value) || 40),
                          })
                        }
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <Input
                        label="Start Angle"
                        type="number"
                        unit="°"
                        value={selectedSection.thetaStart}
                        onChange={(e) =>
                          updateSelectedSection({
                            thetaStart: Number(e.target.value) || 0,
                          })
                        }
                      />
                      <Input
                        label="End Angle"
                        type="number"
                        unit="°"
                        value={selectedSection.thetaEnd}
                        onChange={(e) =>
                          updateSelectedSection({
                            thetaEnd: Number(e.target.value) || 180,
                          })
                        }
                      />
                    </div>
                    <Input
                      label="Row Gap"
                      type="number"
                      min={12}
                      unit="px"
                      value={selectedSection.rowGap}
                      onChange={(e) =>
                        updateSelectedSection({
                          rowGap: Math.max(12, Number(e.target.value) || 12),
                        })
                      }
                    />
                  </>
                )}
                {selectedSection.type === "table" && (
                  <>
                    <div className="grid grid-cols-2 gap-2.5">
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
                        unit="px"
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
                    <Input
                      label="Start Angle"
                      type="number"
                      unit="°"
                      value={selectedSection.startAngle ?? 0}
                      onChange={(e) =>
                        updateSelectedSection({
                          startAngle: Number(e.target.value) || 0,
                        })
                      }
                    />
                  </>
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

          {/* Individual Seat Inspector */}
          {selectedSeatIds.size > 0 && (
            <section className="space-y-3 rounded-md border border-border-strong bg-surface-elevated p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-extrabold text-content">
                  {singleSelectedSeat
                    ? `Seat ${singleSelectedSeat.id}`
                    : `${selectedSeatIds.size} Seats Selected`}
                </h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedSeatIds(new Set())}
                >
                  Clear
                </Button>
              </div>

              {singleSelectedSeat ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Seat X"
                    type="number"
                    unit="px"
                    value={Math.round(singleSelectedSeat.x)}
                    onChange={(e) =>
                      handleMoveSeat(singleSelectedSeat.id, {
                        x: Number(e.target.value) || 0,
                        y: Math.round(singleSelectedSeat.y),
                      })
                    }
                  />
                  <Input
                    label="Seat Y"
                    type="number"
                    unit="px"
                    value={Math.round(singleSelectedSeat.y)}
                    onChange={(e) =>
                      handleMoveSeat(singleSelectedSeat.id, {
                        x: Math.round(singleSelectedSeat.x),
                        y: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <p className="label-mono">Nudge Position (10px)</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleNudgeSelectedSeats(-10, 0)}
                    >
                      &larr; X
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleNudgeSelectedSeats(10, 0)}
                    >
                      X &rarr;
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleNudgeSelectedSeats(0, -10)}
                    >
                      &uarr; Y
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleNudgeSelectedSeats(0, 10)}
                    >
                      Y &darr;
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleSetSelectedSeatsDisabled(true)}
                >
                  Disable
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleSetSelectedSeatsDisabled(false)}
                >
                  Enable
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleResetSelectedSeatPositions}
                >
                  Reset Pos
                </Button>
              </div>
              <p className="text-[11px] text-content-muted">
                Tip: Drag any selected seat or section handle directly on the
                canvas.
              </p>
            </section>
          )}

          {doc.obstructions.length > 0 && (
            <section className="space-y-2 rounded-md border border-border bg-surface-elevated p-4">
              <h2 className="font-display text-sm font-extrabold text-content">
                Obstructions ({doc.obstructions.length})
              </h2>
              <ul className="space-y-1.5 text-xs">
                {doc.obstructions.map((obs) => (
                  <li
                    key={obs.id}
                    className="flex items-center justify-between rounded border border-border bg-surface px-3 py-1.5"
                  >
                    <span className="font-mono text-content">{obs.name}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteObstruction(obs.id)}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-content">
                Stages ({doc.stages.length})
              </h2>
              <Button size="sm" variant="secondary" onClick={handleAddStage}>
                + Stage
              </Button>
            </div>
            {doc.stages.length === 0 ? (
              <p className="text-xs text-content-muted">
                No stages placed. Click + Stage to add one.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {doc.stages.map((st) => {
                  const active = st.id === selectedStageId;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStageId(st.id)}
                      className={cn(
                        "focus-ring rounded-sm border px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                        active
                          ? "border-content bg-content text-surface"
                          : "border-border bg-surface text-content hover:border-content/50",
                      )}
                    >
                      {st.label || st.id}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedStage && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <Input
                      label="Stage Label"
                      value={selectedStage.label}
                      onChange={(e) =>
                        updateSelectedStage({ label: e.target.value })
                      }
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDeleteStage(selectedStage.id)}
                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    Delete
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Stage Width"
                    type="number"
                    min={40}
                    unit="px"
                    value={selectedStage.width}
                    onChange={(e) =>
                      updateSelectedStage({
                        width: Math.max(40, Number(e.target.value) || 40),
                      })
                    }
                  />
                  <Input
                    label="Stage Height"
                    type="number"
                    min={20}
                    unit="px"
                    value={selectedStage.height}
                    onChange={(e) =>
                      updateSelectedStage({
                        height: Math.max(20, Number(e.target.value) || 20),
                      })
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Input
                    label="Stage X"
                    type="number"
                    unit="px"
                    value={selectedStage.x}
                    onChange={(e) =>
                      updateSelectedStage({
                        x: Number(e.target.value) || 0,
                      })
                    }
                  />
                  <Input
                    label="Stage Y"
                    type="number"
                    unit="px"
                    value={selectedStage.y}
                    onChange={(e) =>
                      updateSelectedStage({
                        y: Number(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-md border border-border bg-surface-elevated p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-extrabold text-content">
                Pricing Tiers
              </h2>
              <Badge variant="neutral">{selectedSeatIds.size} selected</Badge>
            </div>
            <ul className="space-y-2 text-xs">
              {doc.tiers.map((tier) => (
                <li
                  key={tier.id}
                  className="flex items-center justify-between rounded border border-border bg-surface px-3 py-2"
                >
                  <span className="flex items-center gap-2 font-semibold text-content">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: tier.color }}
                    />
                    {tier.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-content-muted tabular">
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
        <section className="space-y-3 rounded-md border border-border-strong bg-surface-elevated p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-extrabold text-content">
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
            className="focus-ring w-full rounded border border-border bg-surface p-3 font-mono text-xs text-content"
          />
          {jsonError && (
            <p
              role="alert"
              className="text-xs font-medium text-red-600 dark:text-red-400"
            >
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
