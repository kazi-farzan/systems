"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { CATEGORY_BY_ID } from "@/data/categories";
import { OPTION_BY_ID, type CatalogOption } from "@/data/catalog";
import { NEEDS, type NeedId } from "@/data/needs";
import { worstSeverity, type Finding } from "@/lib/rules-engine";
import { MapCost } from "./CostSummary";
import { FindingsList, SEVERITY_META } from "./Findings";
import type { SwapEntry } from "./types";

type PanelId = "trail" | "warnings" | "needs" | "cost";

type MapToolbarProps = {
  swaps: SwapEntry[];
  findings: Finding[];
  needs: NeedId[];
  options: CatalogOption[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onToggleNeed: (need: NeedId) => void;
  onSelectNode: (nodeId: string) => void;
};

function PanelButton({
  panel,
  open,
  baseId,
  onToggle,
  children,
}: {
  panel: PanelId;
  open: PanelId | null;
  baseId: string;
  onToggle: (panel: PanelId) => void;
  children: ReactNode;
}) {
  return (
    <Button
      size="sm"
      variant={open === panel ? "primary" : "secondary"}
      aria-expanded={open === panel}
      aria-controls={`${baseId}-${panel}`}
      onClick={() => onToggle(panel)}
    >
      {children}
    </Button>
  );
}

function optionName(id: string | null): string {
  return id ? (OPTION_BY_ID[id]?.name ?? id) : "empty";
}

/** Top-left canvas toolbar: undo/redo plus whole-map panels. One panel open at a time. */
export function MapToolbar(props: MapToolbarProps) {
  const { swaps, findings, needs, options, canUndo, canRedo, onUndo, onRedo } = props;
  const [open, setOpen] = useState<PanelId | null>(null);
  const baseId = useId();
  const worst = worstSeverity(findings);

  function toggle(panel: PanelId) {
    setOpen((current) => (current === panel ? null : panel));
  }

  const panelProps = { open, baseId, onToggle: toggle };

  const panelTitles: Record<PanelId, string> = {
    trail: "Decision trail",
    warnings: "Warnings",
    needs: "Project needs",
    cost: "Estimated cost",
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex max-w-[calc(100vw-2rem)] flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={onUndo} disabled={!canUndo} title="Ctrl+Z">
          <span aria-hidden="true">↶</span> Undo
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={onRedo}
          disabled={!canRedo}
          title="Ctrl+Shift+Z"
        >
          Redo <span aria-hidden="true">↷</span>
        </Button>
        <PanelButton panel="trail" {...panelProps}>
          Trail ({swaps.length})
        </PanelButton>
        <PanelButton panel="warnings" {...panelProps}>
          {worst && <span aria-hidden="true">{SEVERITY_META[worst].icon}</span>} Warnings (
          {findings.length})
        </PanelButton>
        <PanelButton panel="needs" {...panelProps}>
          Needs ({needs.length})
        </PanelButton>
        <PanelButton panel="cost" {...panelProps}>
          Cost
        </PanelButton>
      </div>

      {open && (
        <section
          id={`${baseId}-${open}`}
          aria-label={panelTitles[open]}
          className="max-h-[60vh] w-96 max-w-[calc(100vw-2rem)] overflow-y-auto border-3 border-ink bg-surface p-4 shadow-memphis-black"
        >
          <h2 className="mb-3 card-title">{panelTitles[open]}</h2>

          {open === "trail" &&
            (swaps.length === 0 ? (
              <p className="text-muted">No swaps yet. Swap a block to start the trail.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {[...swaps].reverse().map((s) => (
                  <li key={s.id} className="border-b-2 border-ink pb-2 last:border-b-0">
                    <span className="font-bold">{CATEGORY_BY_ID[s.category].label}:</span>{" "}
                    {optionName(s.from)} → {optionName(s.to)}
                    <span className="block text-xs text-muted">
                      {new Date(s.at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </li>
                ))}
              </ol>
            ))}

          {open === "warnings" && (
            <FindingsList
              findings={findings}
              onSelectNode={props.onSelectNode}
              emptyText="No warnings. This map looks sound."
            />
          )}

          {open === "needs" && (
            <fieldset>
              <legend className="mb-2 text-muted">
                What does this project need? Rules use these to warn about mismatches.
              </legend>
              <ul className="flex flex-col gap-2">
                {NEEDS.map((n) => (
                  <li key={n.id}>
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        className="mt-0.5 size-4 accent-accent"
                        checked={needs.includes(n.id)}
                        onChange={() => props.onToggleNeed(n.id)}
                      />
                      {n.label}
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}

          {open === "cost" && <MapCost options={options} />}
        </section>
      )}
    </div>
  );
}
