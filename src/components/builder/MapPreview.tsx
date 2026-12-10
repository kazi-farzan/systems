"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  type DefaultEdgeOptions,
  type NodeTypes,
} from "@xyflow/react";
import { useMemo } from "react";
import type { CategoryId } from "@/data/categories";
import type { NeedId } from "@/data/needs";
import { RULES } from "@/data/rules";
import { tidyLayout } from "@/lib/layout";
import { buildFacts, evaluate, findingsByNode } from "@/lib/rules-engine";
import { BuilderContext, type BuilderContextValue } from "./BuilderContext";
import { SlotNodeView } from "./SlotNodeView";
import type { MapEdge, SlotNode } from "./types";

const nodeTypes = { slot: SlotNodeView } satisfies NodeTypes;
const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "smoothstep",
  markerEnd: { type: MarkerType.ArrowClosed, color: "#1b1b1b", width: 18, height: 18 },
};
const noop = () => {};

export type PreviewMap = {
  blocks: { key: string; category: CategoryId; optionId: string }[];
  connections: [from: string, to: string][];
  needs?: NeedId[];
};

/**
 * A read-only system map drawn with the builder's own pieces (the same block component,
 * layout and rules engine), for pages outside the builder. You can pan and zoom, but
 * not edit. Page scrolling still works: the wheel doesn't zoom here.
 */
export function MapPreview({ map, label }: { map: PreviewMap; label: string }) {
  const { nodes, edges, context } = useMemo(() => {
    const edges: MapEdge[] = map.connections.map(([from, to]) => ({
      id: `e-${from}-${to}`,
      source: from,
      target: to,
    }));
    const nodes: SlotNode[] = tidyLayout(
      map.blocks.map((b) => ({
        id: b.key,
        type: "slot" as const,
        position: { x: 0, y: 0 },
        data: { category: b.category, optionId: b.optionId },
      })),
      edges,
    );
    const findings = evaluate(RULES, buildFacts({ nodes, edges, needs: map.needs ?? [] }));
    const context: BuilderContextValue = {
      swapOption: noop,
      dragging: null,
      hoverNodeId: null,
      findingsByNode: findingsByNode(findings),
      readOnly: true,
    };
    return { nodes, edges, context };
  }, [map]);

  return (
    <div role="group" aria-label={label} className="h-80 border-3 border-ink sm:h-96">
      <ReactFlowProvider>
        <BuilderContext value={context}>
          <ReactFlow<SlotNode, MapEdge>
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            deleteKeyCode={null}
            zoomOnScroll={false}
            preventScrolling={false}
            forceColorMode="light"
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.3}
            maxZoom={1.5}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.4}
              color="#1b1b1b"
              bgColor="#fff8ef"
            />
            <Controls showInteractive={false} position="bottom-left" />
          </ReactFlow>
        </BuilderContext>
      </ReactFlowProvider>
    </div>
  );
}
