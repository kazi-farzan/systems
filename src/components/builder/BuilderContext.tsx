"use client";

import { createContext, useContext } from "react";
import type { Finding } from "@/lib/rules-engine";
import type { DragPayload } from "./types";

export type BuilderContextValue = {
  /** Put a catalog option into a slot (records history, shows a toast, animates). */
  swapOption: (nodeId: string, optionId: string) => void;
  /** What's being dragged from the parts bin right now, if anything. */
  dragging: DragPayload | null;
  /** Node currently under the cursor during a drag. */
  hoverNodeId: string | null;
  /** Rule findings per block id, for the warning badges. */
  findingsByNode: Record<string, Finding[]>;
  /** View only (small screens, the About page): no swap dropdown, no delete button. */
  readOnly?: boolean;
};

export const BuilderContext = createContext<BuilderContextValue | null>(null);

export function useBuilder(): BuilderContextValue {
  const ctx = useContext(BuilderContext);
  if (!ctx) throw new Error("useBuilder must be used inside the Builder");
  return ctx;
}
