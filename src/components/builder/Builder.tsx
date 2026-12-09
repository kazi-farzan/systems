"use client";

import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type DefaultEdgeOptions,
  type IsValidConnection,
  type NodeTypes,
  type OnConnect,
} from "@xyflow/react";
import { useCallback, useRef, type DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Circle, Squiggle, Triangle } from "@/components/ui/Decorations";
import { CATEGORY_BY_ID, categoryStyle, type CategoryId } from "@/data/categories";
import { PartsBin } from "./PartsBin";
import { SlotNodeView } from "./SlotNodeView";
import {
  DND_MIME,
  makeSlotNode,
  STARTER_EDGES,
  STARTER_NODES,
  type MapEdge,
  type SlotNode,
} from "./types";

// Defined outside the component so React Flow doesn't see a "new" object every render.
const nodeTypes = { slot: SlotNodeView } satisfies NodeTypes;

const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "smoothstep", // right-angled lines read more like a system diagram
  markerEnd: { type: MarkerType.ArrowClosed, color: "#1b1b1b", width: 18, height: 18 },
};

// Node size, used to center a dropped node on the cursor.
const NODE_HALF_WIDTH = 100;
const NODE_HALF_HEIGHT = 35;

function isCategoryId(value: string): value is CategoryId {
  return value in CATEGORY_BY_ID;
}

/** A node can't connect to itself. */
const isValidConnection: IsValidConnection<MapEdge> = (c) => c.source !== c.target;

function BuilderCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<SlotNode>(STARTER_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<MapEdge>(STARTER_EDGES);
  const { screenToFlowPosition } = useReactFlow<SlotNode, MapEdge>();
  const canvasRef = useRef<HTMLDivElement>(null);
  const clickAdds = useRef(0);

  const onConnect: OnConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  // Allow dropping: browsers refuse drops unless dragover calls preventDefault.
  const onDragOver = useCallback((event: DragEvent) => {
    if (!event.dataTransfer.types.includes(DND_MIME)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      const category = event.dataTransfer.getData(DND_MIME);
      if (!isCategoryId(category)) return; // not one of our parts
      event.preventDefault();
      // Convert screen pixels to canvas coordinates (accounts for pan and zoom).
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const position = { x: point.x - NODE_HALF_WIDTH, y: point.y - NODE_HALF_HEIGHT };
      setNodes((nds) => [...nds, makeSlotNode(category, position)]);
    },
    [screenToFlowPosition, setNodes],
  );

  /** Click / keyboard add: place in the middle of the visible canvas, nudged so repeats don't stack. */
  const addAtCenter = useCallback(
    (category: CategoryId) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const nudge = (clickAdds.current++ % 5) * 24;
      const point = screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      const position = {
        x: point.x - NODE_HALF_WIDTH + nudge,
        y: point.y - NODE_HALF_HEIGHT + nudge,
      };
      setNodes((nds) => [...nds, makeSlotNode(category, position)]);
    },
    [screenToFlowPosition, setNodes],
  );

  const resetToStarter = useCallback(() => {
    setNodes(STARTER_NODES);
    setEdges(STARTER_EDGES);
  }, [setNodes, setEdges]);

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <PartsBin onAdd={addAtCenter} />

      <div
        ref={canvasRef}
        className="relative min-h-[520px] flex-1"
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <div className="absolute inset-0">
          <ReactFlow<SlotNode, MapEdge>
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            deleteKeyCode={["Backspace", "Delete"]}
            forceColorMode="light" // React Flow would otherwise follow the OS dark mode
            fitView
            fitViewOptions={{ maxZoom: 1 }}
            minZoom={0.25}
            maxZoom={2}
          >
            {/* Dot grid from the stylebook: 1.4px ink dots every 22px on warm white. */}
            <Background
              variant={BackgroundVariant.Dots}
              gap={22}
              size={1.4}
              color="#1b1b1b"
              bgColor="#fff8ef"
            />
            <Controls showInteractive={false} position="bottom-left" />
            <MiniMap<SlotNode>
              position="bottom-right"
              className="max-md:hidden"
              pannable
              zoomable
              ariaLabel="Overview map of the canvas"
              bgColor="#ffffff"
              maskColor="rgba(27, 27, 27, 0.12)"
              nodeColor={(node) => categoryStyle(node.data.category).hex}
              nodeStrokeColor="#1b1b1b"
              nodeStrokeWidth={6}
              nodeBorderRadius={0}
            />
            <Panel position="top-right" className="max-md:hidden">
              <p className="border-3 border-ink bg-surface px-3 py-2 text-xs">
                Drag from a <strong>right</strong> handle to a <strong>left</strong> handle to
                connect. Select + <kbd className="font-bold">Delete</kbd> removes. Scroll to zoom.
              </p>
            </Panel>
          </ReactFlow>
        </div>

        {nodes.length === 0 && (
          // Empty state: decorations are allowed here (brief, section 3).
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <Card shadow="pink" className="pointer-events-auto relative max-w-sm text-center">
              <Triangle className="absolute -top-6 -left-6 -rotate-12" />
              <Circle className="absolute -right-4 -bottom-4" />
              <CardTitle className="inline-block">Empty canvas</CardTitle>
              <p className="text-muted">
                Drag a part from the bin to start sketching, or begin with a basic web app.
              </p>
              <Squiggle className="mx-auto my-4" />
              <Button variant="ghost" onClick={resetToStarter}>
                Start with Frontend → Backend → Database
              </Button>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The whole builder. ReactFlowProvider shares the canvas state, so components
 * outside <ReactFlow> (like the drop handler) can use useReactFlow().
 */
export function Builder() {
  return (
    <ReactFlowProvider>
      <BuilderCanvas />
    </ReactFlowProvider>
  );
}
