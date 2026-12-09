"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NeedId } from "@/data/needs";
import type { MapEdge, SlotNode, SwapEntry } from "./types";

/** Everything that undo/redo restores. */
export type MapSnapshot = {
  nodes: SlotNode[];
  edges: MapEdge[];
  swaps: SwapEntry[];
  needs: NeedId[];
};

const LIMIT = 100; // keep the last 100 steps

/**
 * Snapshot-based undo/redo.
 * Call takeSnapshot() just BEFORE any change. undo() restores the last snapshot
 * (and remembers the present for redo()).
 *
 * The latest map is kept in a ref, so takeSnapshot never changes identity. That matters:
 * it's used by handlers passed to every node, and the map changes on every frame of a drag.
 */
export function useUndoRedo(current: MapSnapshot, restore: (snapshot: MapSnapshot) => void) {
  const [past, setPast] = useState<MapSnapshot[]>([]);
  const [future, setFuture] = useState<MapSnapshot[]>([]);

  const currentRef = useRef(current);
  useLayoutEffect(() => {
    currentRef.current = current;
  }, [current]);

  const takeSnapshot = useCallback(() => {
    const snapshot = currentRef.current;
    setPast((p) => [...p.slice(-(LIMIT - 1)), snapshot]);
    setFuture([]); // a new change makes the old "redo" path meaningless
  }, []);

  const undo = useCallback(() => {
    const previous = past.at(-1);
    if (!previous) return;
    const present = currentRef.current;
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [...f, present]);
    restore(previous);
  }, [past, restore]);

  const redo = useCallback(() => {
    const next = future.at(-1);
    if (!next) return;
    const present = currentRef.current;
    setFuture((f) => f.slice(0, -1));
    setPast((p) => [...p, present]);
    restore(next);
  }, [future, restore]);

  // Keyboard: Ctrl/Cmd+Z = undo, Ctrl/Cmd+Shift+Z or Ctrl+Y = redo.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      // Leave typing fields alone: there Ctrl+Z should undo the text, not the map.
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  return { takeSnapshot, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0 };
}
