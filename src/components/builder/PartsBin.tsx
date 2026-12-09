"use client";

import { useState, type DragEvent } from "react";
import { Input } from "@/components/ui/Input";
import { CATEGORIES, CATEGORY_BY_ID, GROUP_STYLES, type CategoryId } from "@/data/categories";
import { CATALOG, optionsForCategory, type CatalogOption } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { DND_MIME, type DragPayload } from "./types";

type PartsBinProps = {
  /** Click / Enter on an option: swap into the selected slot, or add a new node. */
  onPick: (payload: DragPayload) => void;
  onDragStart: (payload: DragPayload) => void;
  onDragEnd: () => void;
  /** Category of the selected node, if any: its options are shown first. */
  selectedCategory: CategoryId | null;
};

// Categories open by default: the core of most systems.
const OPEN_BY_DEFAULT = new Set<CategoryId>(["frontend", "backend", "database"]);

/** Left sidebar: drag an option onto the canvas (or onto a slot to swap), or click it. */
export function PartsBin({ onPick, onDragStart, onDragEnd, selectedCategory }: PartsBinProps) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const matches = q
    ? CATALOG.filter(
        (o) =>
          o.name.toLowerCase().includes(q) ||
          CATEGORY_BY_ID[o.category].label.toLowerCase().includes(q),
      )
    : [];

  function handleDragStart(event: DragEvent, option: CatalogOption) {
    const payload: DragPayload = { category: option.category, optionId: option.id };
    // Put the option on the drag "clipboard"; the canvas reads it on drop.
    event.dataTransfer.setData(DND_MIME, JSON.stringify(payload));
    event.dataTransfer.effectAllowed = "copy";
    onDragStart(payload);
  }

  function renderOption(option: CatalogOption) {
    const style = GROUP_STYLES[CATEGORY_BY_ID[option.category].group];
    return (
      <li key={option.id}>
        <button
          type="button"
          draggable
          title={option.summary}
          onDragStart={(e) => handleDragStart(e, option)}
          onDragEnd={onDragEnd}
          onClick={() => onPick({ category: option.category, optionId: option.id })}
          className={cn(
            "w-full cursor-grab border-3 border-ink px-3 py-1.5 text-left font-bold active:cursor-grabbing",
            "transition-transform motion-safe:hover:-translate-y-0.5",
            style.fill,
            style.text,
          )}
        >
          {option.name}
        </button>
      </li>
    );
  }

  return (
    <aside
      aria-labelledby="parts-bin-title"
      className="flex flex-col gap-3 border-ink bg-surface p-4 max-md:max-h-80 max-md:border-b-3 md:w-64 md:border-r-3"
    >
      <h2 id="parts-bin-title" className="self-start card-title">
        Parts bin
      </h2>
      <p className="text-muted">
        Drag onto the canvas to add, or onto a matching block to swap. Click to add, or to swap the
        selected block.
      </p>
      <Input
        label="Search parts"
        type="search"
        placeholder="e.g. Postgres, Stripe"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="-mx-1 flex-1 overflow-y-auto px-1">
        {q ? (
          matches.length > 0 ? (
            <ul className="flex flex-col gap-2">{matches.map(renderOption)}</ul>
          ) : (
            <p className="text-muted">No parts match “{query}”.</p>
          )
        ) : (
          <div className="flex flex-col gap-3">
            {selectedCategory && (
              <section
                aria-labelledby="selected-slot-parts"
                className="border-3 border-ink bg-paper p-2"
              >
                <h3 id="selected-slot-parts" className="mb-2 text-xs font-bold uppercase">
                  Swap the selected {CATEGORY_BY_ID[selectedCategory].label} block
                </h3>
                <ul className="flex flex-col gap-2">
                  {optionsForCategory(selectedCategory).map(renderOption)}
                </ul>
              </section>
            )}
            {CATEGORIES.map((category) => (
              <details key={category.id} open={OPEN_BY_DEFAULT.has(category.id)} className="group">
                <summary className="cursor-pointer py-1 font-extrabold">
                  {category.label}{" "}
                  <span className="font-normal text-muted">· {category.description}</span>
                </summary>
                <ul className="mt-1 mb-2 flex flex-col gap-2">
                  {optionsForCategory(category.id).map(renderOption)}
                </ul>
              </details>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
