"use client";

import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { memo, useEffect, useRef } from "react";
import { Badge } from "@/components/ui/Badge";
import { IconButton } from "@/components/ui/Button";
import { worstSeverity } from "@/lib/rules-engine";
import { CATEGORY_BY_ID, categoryStyle } from "@/data/categories";
import { OPTION_BY_ID, optionsForCategory } from "@/data/catalog";
import { cn } from "@/lib/cn";
import { useBuilder } from "./BuilderContext";
import { SEVERITY_META } from "./Findings";
import type { SlotNode } from "./types";

// Square Memphis handles. Tailwind utilities beat React Flow's `xyflow` CSS layer.
const handleClasses = "size-3.5 rounded-none border-2 border-ink bg-surface";

// A quick sideways shake with a small "pop". No rotation: canvas nodes are never rotated.
const SWAP_KEYFRAMES: Keyframe[] = [
  { transform: "translateX(0) scale(1)" },
  { transform: "translateX(-6px) scale(1.05)" },
  { transform: "translateX(6px) scale(1.05)" },
  { transform: "translateX(-3px) scale(1.02)" },
  { transform: "translateX(0) scale(1)" },
];

/**
 * One slot on the canvas: a Memphis card colored by category, holding one catalog option.
 * `memo` = only re-render when this node's props change, not on every canvas move.
 */
export const SlotNodeView = memo(function SlotNodeView({
  id,
  data,
  selected,
}: NodeProps<SlotNode>) {
  const { deleteElements } = useReactFlow();
  const { swapOption, dragging, hoverNodeId, findingsByNode, readOnly } = useBuilder();
  const findings = findingsByNode[id] ?? [];
  const worst = worstSeverity(findings);
  const category = CATEGORY_BY_ID[data.category];
  const style = categoryStyle(data.category);
  const option = data.optionId ? OPTION_BY_ID[data.optionId] : undefined;

  // Drop-target highlighting while dragging a matching option from the parts bin.
  const isValidTarget = dragging?.category === data.category;
  const isHoverTarget = isValidTarget && hoverNodeId === id;

  // Play the swap animation when lastSwapAt changes (not on first render).
  const cardRef = useRef<HTMLDivElement>(null);
  const seenSwapAt = useRef(data.lastSwapAt);
  useEffect(() => {
    if (data.lastSwapAt === seenSwapAt.current) return;
    seenSwapAt.current = data.lastSwapAt;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cardRef.current?.animate(SWAP_KEYFRAMES, { duration: 450, easing: "ease-in-out" });
  }, [data.lastSwapAt]);

  return (
    <div
      ref={cardRef}
      className={cn(
        "relative w-[200px] border-3 border-ink p-3",
        style.fill,
        style.text,
        style.shadow,
        selected && "outline-3 outline-offset-4 outline-ink outline-dashed",
        isValidTarget && !isHoverTarget && "outline-3 outline-offset-4 outline-accent",
        isHoverTarget && "outline-[6px] outline-offset-4 outline-accent",
      )}
    >
      <Handle type="target" position={Position.Left} className={handleClasses} />

      {worst && (
        // Warning badge: count + worst severity (icon and color). Badges may tilt; cards don't.
        <Badge
          color={SEVERITY_META[worst].badge}
          tilt="left"
          className="absolute -top-3.5 -left-3"
          title={findings.map((f) => f.title).join("\n")}
        >
          <span aria-hidden="true">{SEVERITY_META[worst].icon}</span> {findings.length}
          <span className="sr-only">
            {" "}
            {findings.length === 1 ? "finding" : "findings"}, worst: {SEVERITY_META[worst].label}
          </span>
        </Badge>
      )}

      <p className="text-xs font-bold tracking-wide uppercase">{category.label}</p>
      <p className="mt-1 text-card-title">{option?.name ?? "Not chosen yet"}</p>

      {/* Swap without dragging. nodrag: interacting must not drag the node. */}
      {!readOnly && (
        <select
          aria-label={`Choose ${category.label} option`}
          className="nodrag mt-2 w-full cursor-pointer border-2 border-ink bg-surface px-1 py-0.5 text-xs text-ink"
          value={data.optionId ?? ""}
          onChange={(e) => swapOption(id, e.target.value)}
        >
          {data.optionId === null && (
            <option value="" disabled>
              Choose…
            </option>
          )}
          {optionsForCategory(data.category).map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      )}

      {isValidTarget && (
        <p className="mt-2 border-2 border-ink bg-surface px-1 text-center text-xs font-bold text-ink">
          {isHoverTarget ? "Release to swap" : "Drop here to swap"}
        </p>
      )}

      {selected && !readOnly && (
        <IconButton
          label={`Delete ${category.label} block`}
          icon="✕"
          variant="danger"
          // nodrag/nopan: clicking this button must not start dragging the node or canvas.
          className="nodrag nopan absolute -top-4 -right-4"
          onClick={() => deleteElements({ nodes: [{ id }] })}
        />
      )}

      <Handle type="source" position={Position.Right} className={handleClasses} />
    </div>
  );
});
