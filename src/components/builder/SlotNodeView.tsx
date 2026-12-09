"use client";

import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import { IconButton } from "@/components/ui/Button";
import { CATEGORY_BY_ID, categoryStyle } from "@/data/categories";
import { cn } from "@/lib/cn";
import type { SlotNode } from "./types";

// Square Memphis handles. Tailwind utilities beat React Flow's `xyflow` CSS layer.
const handleClasses = "size-3.5 rounded-none border-2 border-ink bg-surface";

/**
 * One slot on the canvas. A Memphis card colored by category. Never rotated (brief rule).
 * `memo` = only re-render when this node's props change, not on every canvas move.
 */
export const SlotNodeView = memo(function SlotNodeView({
  id,
  data,
  selected,
}: NodeProps<SlotNode>) {
  const { deleteElements } = useReactFlow();
  const category = CATEGORY_BY_ID[data.category];
  const style = categoryStyle(data.category);

  return (
    <div
      className={cn(
        "relative w-[200px] border-3 border-ink p-3",
        style.fill,
        style.text,
        style.shadow,
        selected && "outline-3 outline-offset-4 outline-ink outline-dashed",
      )}
    >
      <Handle type="target" position={Position.Left} className={handleClasses} />

      <p className="text-xs font-bold tracking-wide uppercase">{category.label}</p>
      <p className="mt-1 text-card-title">{data.optionId ?? "Not chosen yet"}</p>

      {selected && (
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
