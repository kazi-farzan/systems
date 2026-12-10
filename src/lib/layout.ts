import dagre from "@dagrejs/dagre";

type LayoutNode = {
  id: string;
  position: { x: number; y: number };
  /** Size React Flow measured on screen, if known. */
  measured?: { width?: number; height?: number };
};

// Fallback size before React Flow has measured a block (e.g. a preset that just loaded).
const DEFAULT_WIDTH = 200;
const DEFAULT_HEIGHT = 130;

/**
 * Arrange blocks left-to-right in the direction of the arrows, using dagre:
 * it assigns each block a column ("rank") from the arrows, then orders blocks
 * within each column to minimize crossing lines.
 */
export function tidyLayout<N extends LayoutNode>(
  nodes: N[],
  edges: { source: string; target: string }[],
): N[] {
  const g = new dagre.graphlib.Graph();
  g.setGraph({ rankdir: "LR", nodesep: 60, ranksep: 110, marginx: 20, marginy: 20 });
  g.setDefaultEdgeLabel(() => ({}));

  for (const n of nodes) {
    g.setNode(n.id, {
      width: n.measured?.width ?? DEFAULT_WIDTH,
      height: n.measured?.height ?? DEFAULT_HEIGHT,
    });
  }
  for (const e of edges) {
    if (g.hasNode(e.source) && g.hasNode(e.target)) g.setEdge(e.source, e.target);
  }

  dagre.layout(g);

  return nodes.map((n) => {
    const placed = g.node(n.id);
    if (!placed) return n;
    // dagre gives the CENTER of each block; React Flow positions by the TOP-LEFT corner.
    const width = n.measured?.width ?? DEFAULT_WIDTH;
    const height = n.measured?.height ?? DEFAULT_HEIGHT;
    return { ...n, position: { x: placed.x - width / 2, y: placed.y - height / 2 } };
  });
}
