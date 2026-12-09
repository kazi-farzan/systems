"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
  /** Optional extra after the label, e.g. a warning-count <Badge>. */
  badge?: ReactNode;
};

type TabsProps = {
  items: TabItem[];
  /** Accessible name for the whole tab list, e.g. "Inspector". */
  label: string;
  /** Uncontrolled: which tab starts selected. */
  defaultValue?: string;
  /** Controlled: the parent decides which tab is selected... */
  value?: string;
  /** ...and is told when the user picks another. */
  onValueChange?: (id: string) => void;
  className?: string;
};

/**
 * Accessible tabs (WAI-ARIA pattern): Left/Right arrows move between tabs,
 * Home/End jump to the first/last, and only the selected tab is in the Tab order.
 */
export function Tabs({ items, label, defaultValue, value, onValueChange, className }: TabsProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.id);
  const selected = value ?? internal;
  const baseId = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function select(id: string) {
    if (value === undefined) setInternal(id);
    onValueChange?.(id);
  }

  function onKeyDown(event: KeyboardEvent, index: number) {
    const last = items.length - 1;
    const next =
      event.key === "ArrowRight"
        ? index === last
          ? 0
          : index + 1
        : event.key === "ArrowLeft"
          ? index === 0
            ? last
            : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    select(items[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
        {items.map((item, index) => {
          const isSelected = item.id === selected;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => select(item.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 border-3 border-ink px-3 py-1.5 font-bold",
                isSelected ? "bg-accent text-on-accent" : "bg-surface text-ink hover:bg-yellow",
              )}
            >
              {item.label}
              {item.badge}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== selected}
          tabIndex={0}
          className="mt-3 border-3 border-ink bg-surface p-5"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
