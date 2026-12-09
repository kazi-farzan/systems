"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { CATEGORY_BY_ID } from "@/data/categories";
import { OPTION_BY_ID } from "@/data/catalog";
import type { SwapEntry } from "./types";

type HistoryToolbarProps = {
  swaps: SwapEntry[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
};

function optionName(id: string | null): string {
  return id ? (OPTION_BY_ID[id]?.name ?? id) : "empty";
}

/** Undo / Redo, plus the decision trail: every swap made, newest first. */
export function HistoryToolbar({ swaps, canUndo, canRedo, onUndo, onRedo }: HistoryToolbarProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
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
        <Button
          size="sm"
          variant="ghost"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
        >
          Decision trail ({swaps.length})
        </Button>
      </div>

      {open && (
        <section
          id={panelId}
          aria-label="Decision trail"
          className="max-h-72 w-80 overflow-y-auto border-3 border-ink bg-surface p-3 shadow-memphis-black"
        >
          {swaps.length === 0 ? (
            <p className="text-muted">No swaps yet. Swap a block to start the trail.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {[...swaps].reverse().map((s) => (
                <li key={s.id} className="border-b-2 border-ink pb-2 last:border-b-0">
                  <span className="font-bold">{CATEGORY_BY_ID[s.category].label}:</span>{" "}
                  {optionName(s.from)} → {optionName(s.to)}
                  <span className="block text-xs text-muted">
                    {new Date(s.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </div>
  );
}
