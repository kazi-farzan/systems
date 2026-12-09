import type { Edge, Node } from "@xyflow/react";
import type { CategoryId } from "@/data/categories";

/**
 * A "slot" on the canvas: a category (e.g. Database) and the catalog option filling it.
 * Must be a `type`, not an `interface`: React Flow requires Record<string, unknown>.
 */
export type SlotData = {
  category: CategoryId;
  /** Catalog option id (e.g. "postgresql"), or null for an empty slot. */
  optionId: string | null;
  /** Set on every swap; changing it replays the swap animation. */
  lastSwapAt?: number;
};

export type SlotNode = Node<SlotData, "slot">;
export type MapEdge = Edge;

/** One entry in the decision trail: "Database: Firestore → PostgreSQL". */
export type SwapEntry = {
  id: number;
  nodeId: string;
  category: CategoryId;
  from: string | null;
  to: string;
  at: number;
};

/** What is being dragged from the parts bin. */
export type DragPayload = { category: CategoryId; optionId: string };

/** MIME type used when dragging from the parts bin, so random drags are ignored. */
export const DND_MIME = "application/x-systems-option";

let counter = 0;
/** Unique-enough id for a new node (no crypto needed, works on plain http too). */
export function newNodeId(category: CategoryId): string {
  counter += 1;
  return `${category}-${Date.now().toString(36)}-${counter}`;
}

export function makeSlotNode(
  category: CategoryId,
  position: { x: number; y: number },
  optionId: string | null = null,
): SlotNode {
  return {
    id: newNodeId(category),
    type: "slot",
    position,
    data: { category, optionId },
  };
}

/** Starter map shown on first load: Frontend -> Backend -> Database. */
export const STARTER_NODES: SlotNode[] = [
  {
    id: "start-frontend",
    type: "slot",
    position: { x: 0, y: 80 },
    data: { category: "frontend", optionId: null },
  },
  {
    id: "start-backend",
    type: "slot",
    position: { x: 300, y: 80 },
    data: { category: "backend", optionId: null },
  },
  {
    id: "start-database",
    type: "slot",
    position: { x: 600, y: 80 },
    data: { category: "database", optionId: null },
  },
];

export const STARTER_EDGES: MapEdge[] = [
  { id: "e-start-frontend-backend", source: "start-frontend", target: "start-backend" },
  { id: "e-start-backend-database", source: "start-backend", target: "start-database" },
];
