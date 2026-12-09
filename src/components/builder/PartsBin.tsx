"use client";

import type { DragEvent } from "react";
import { CATEGORIES, GROUP_STYLES, type CategoryId } from "@/data/categories";
import { cn } from "@/lib/cn";
import { DND_MIME } from "./types";

type PartsBinProps = {
  /** Click / Enter: add the part in the middle of the current view. */
  onAdd: (category: CategoryId) => void;
};

/** Left sidebar: drag a part onto the canvas, or click it. */
export function PartsBin({ onAdd }: PartsBinProps) {
  function onDragStart(event: DragEvent, category: CategoryId) {
    // Put the category on the drag "clipboard"; the canvas reads it on drop.
    event.dataTransfer.setData(DND_MIME, category);
    event.dataTransfer.effectAllowed = "copy";
  }

  return (
    <aside
      aria-labelledby="parts-bin-title"
      className="flex flex-col gap-3 overflow-y-auto border-ink bg-surface p-4 max-md:border-b-3 md:w-60 md:border-r-3"
    >
      <h2 id="parts-bin-title" className="self-start card-title">
        Parts bin
      </h2>
      <p className="text-muted">Drag a part onto the canvas, or click to add it.</p>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-1">
        {CATEGORIES.map((category) => {
          const style = GROUP_STYLES[category.group];
          return (
            <li key={category.id}>
              <button
                type="button"
                draggable
                onDragStart={(e) => onDragStart(e, category.id)}
                onClick={() => onAdd(category.id)}
                className={cn(
                  "w-full cursor-grab border-3 border-ink px-3 py-2 text-left active:cursor-grabbing",
                  "transition-transform motion-safe:hover:-translate-y-0.5",
                  style.fill,
                  style.text,
                )}
              >
                <span className="block font-extrabold">{category.label}</span>
                <span className="block text-xs">{category.description}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
