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
  type OnBeforeDelete,
} from "@xyflow/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Circle, Squiggle, Triangle } from "@/components/ui/Decorations";
import { useToast } from "@/components/ui/Toast";
import { CATEGORY_BY_ID, categoryStyle, type CategoryId } from "@/data/categories";
import { OPTION_BY_ID, describeSwap, type CatalogOption } from "@/data/catalog";
import type { NeedId } from "@/data/needs";
import { PRESET_BY_ID, type PresetId } from "@/data/presets";
import { RULES } from "@/data/rules";
import { downloadText, slugify } from "@/lib/download";
import { tidyLayout } from "@/lib/layout";
import {
  fromSavedMap,
  parseMapFile,
  presetToMap,
  toSavedMap,
  type MapState,
  type SavedMap,
} from "@/lib/map-file";
import { buildFacts, evaluate, findingsByNode } from "@/lib/rules-engine";
import { saveMap } from "@/lib/storage";
import { useMediaQuery } from "@/lib/use-media-query";
import { BuilderContext, type BuilderContextValue } from "./BuilderContext";
import { Inspector } from "./Inspector";
import { MapToolbar } from "./MapToolbar";
import { PartsBin } from "./PartsBin";
import { SlotNodeView } from "./SlotNodeView";
import { TopBar } from "./TopBar";
import {
  DND_MIME,
  makeSlotNode,
  STARTER_EDGES,
  STARTER_NODES,
  type DragPayload,
  type MapEdge,
  type SlotNode,
  type SwapEntry,
} from "./types";
import { useUndoRedo, type MapSnapshot } from "./useUndoRedo";

// Defined outside the component so React Flow doesn't see a "new" object every render.
const nodeTypes = { slot: SlotNodeView } satisfies NodeTypes;

const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "smoothstep", // right-angled lines read more like a system diagram
  markerEnd: { type: MarkerType.ArrowClosed, color: "#1b1b1b", width: 18, height: 18 },
};

// Node size, used to center a dropped node on the cursor.
const NODE_HALF_WIDTH = 100;
const NODE_HALF_HEIGHT = 50;

/** A node can't connect to itself. */
const isValidConnection: IsValidConnection<MapEdge> = (c) => c.source !== c.target;

/** Parse and validate what was dropped. Anything not from our parts bin is ignored. */
function readPayload(event: DragEvent): DragPayload | null {
  try {
    const parsed = JSON.parse(event.dataTransfer.getData(DND_MIME)) as DragPayload;
    const option = OPTION_BY_ID[parsed.optionId];
    return option && option.category === parsed.category ? parsed : null;
  } catch {
    return null;
  }
}

/** Which canvas node (if any) is under this screen point? React Flow tags nodes with data-id. */
function nodeIdAt(x: number, y: number): string | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>(".react-flow__node");
  return el?.dataset.id ?? null;
}

function BuilderCanvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState<SlotNode>(STARTER_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<MapEdge>(STARTER_EDGES);
  const [swaps, setSwaps] = useState<SwapEntry[]>([]);
  const [needs, setNeeds] = useState<NeedId[]>([]);
  const [presetId, setPresetId] = useState<PresetId | null>(null);
  const [mapName, setMapName] = useState("Untitled map");
  const [dragging, setDragging] = useState<DragPayload | null>(null);
  const [hoverNodeId, setHoverNodeId] = useState<string | null>(null);
  const { screenToFlowPosition, deleteElements, fitView } = useReactFlow<SlotNode, MapEdge>();
  const { toast } = useToast();
  // Phones and small tablets: look, don't edit (the brief: "best on a laptop").
  const readOnly = useMediaQuery("(max-width: 767px)");
  const canvasRef = useRef<HTMLDivElement>(null);
  const clickAdds = useRef(0);
  const swapIds = useRef(0);

  // ── Undo / redo ──────────────────────────────────────────────
  const current = useMemo<MapSnapshot>(
    () => ({ nodes, edges, swaps, needs, presetId }),
    [nodes, edges, swaps, needs, presetId],
  );
  const restore = useCallback(
    (s: MapSnapshot) => {
      setNodes(s.nodes);
      setEdges(s.edges);
      setSwaps(s.swaps);
      setNeeds(s.needs);
      setPresetId(s.presetId);
    },
    [setNodes, setEdges],
  );
  const { takeSnapshot, undo, redo, canUndo, canRedo } = useUndoRedo(current, restore);

  // ── Rules ─────────────────────────────────────────────────────
  // Rules only care about WHAT is on the map, not WHERE. This key ignores positions,
  // so dragging a block around doesn't re-run every rule on each frame.
  const slotsKey = JSON.stringify(
    nodes.map((n) => ({
      id: n.id,
      data: { category: n.data.category, optionId: n.data.optionId },
    })),
  );
  const findings = useMemo(
    () => evaluate(RULES, buildFacts({ nodes: JSON.parse(slotsKey), edges, needs })),
    [slotsKey, edges, needs],
  );
  const byNode = useMemo(() => findingsByNode(findings), [findings]);
  const mapFindings = useMemo(() => findings.filter((f) => f.nodeIds.length === 0), [findings]);

  /** Chosen options on the map, for cost totals. */
  const mapOptions = useMemo(
    () =>
      (JSON.parse(slotsKey) as { data: { optionId: string | null } }[])
        .map((n) => (n.data.optionId ? OPTION_BY_ID[n.data.optionId] : undefined))
        .filter((o): o is CatalogOption => Boolean(o)),
    [slotsKey],
  );

  const toggleNeed = useCallback(
    (need: NeedId) => {
      takeSnapshot();
      setNeeds((ns) => (ns.includes(need) ? ns.filter((n) => n !== need) : [...ns, need]));
    },
    [takeSnapshot],
  );

  // Latest nodes for event handlers, without re-creating them on every drag frame.
  const nodesRef = useRef(nodes);
  useLayoutEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  // ── Swapping: the core interaction ───────────────────────────
  const swapOption = useCallback(
    (nodeId: string, optionId: string) => {
      const node = nodesRef.current.find((n) => n.id === nodeId);
      const to = OPTION_BY_ID[optionId];
      if (!node || !to || to.category !== node.data.category) return;
      if (node.data.optionId === optionId) return; // nothing changes
      const from = node.data.optionId ? OPTION_BY_ID[node.data.optionId] : undefined;
      const now = Date.now();

      takeSnapshot();
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, optionId, lastSwapAt: now } } : n,
        ),
      );
      setSwaps((s) => [
        ...s,
        {
          id: ++swapIds.current,
          nodeId,
          category: node.data.category,
          from: node.data.optionId,
          to: optionId,
          at: now,
        },
      ]);
      toast(
        from
          ? { title: `${from.name} → ${to.name}`, description: describeSwap(from, to) }
          : {
              title: `${CATEGORY_BY_ID[node.data.category].label}: ${to.name}`,
              description: to.summary,
            },
      );
    },
    [takeSnapshot, setNodes, toast],
  );

  const addNode = useCallback(
    (category: CategoryId, position: { x: number; y: number }, optionId: string | null) => {
      takeSnapshot();
      setNodes((nds) => [...nds, makeSlotNode(category, position, optionId)]);
    },
    [takeSnapshot, setNodes],
  );

  // ── Canvas events ────────────────────────────────────────────
  const onConnect = useCallback(
    (connection: Connection) => {
      takeSnapshot();
      setEdges((eds) => addEdge(connection, eds));
    },
    [takeSnapshot, setEdges],
  );

  // Runs before any delete (keyboard or button), so the delete can be undone.
  const onBeforeDelete: OnBeforeDelete<SlotNode, MapEdge> = useCallback(async () => {
    takeSnapshot();
    return true;
  }, [takeSnapshot]);

  // ── Drag and drop from the parts bin ─────────────────────────
  const endDrag = useCallback(() => {
    setDragging(null);
    setHoverNodeId(null);
  }, []);

  const onDragOver = useCallback((event: DragEvent) => {
    if (!event.dataTransfer.types.includes(DND_MIME)) return;
    event.preventDefault(); // browsers refuse drops unless dragover calls this
    event.dataTransfer.dropEffect = "copy";
    const id = nodeIdAt(event.clientX, event.clientY);
    setHoverNodeId((prev) => (prev === id ? prev : id));
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      const payload = readPayload(event);
      endDrag();
      if (!payload) return;
      event.preventDefault();

      // Dropped onto a block of the same category? Swap it instead of adding a node.
      const targetId = nodeIdAt(event.clientX, event.clientY);
      const target = targetId ? nodesRef.current.find((n) => n.id === targetId) : undefined;
      if (target && target.data.category === payload.category) {
        swapOption(target.id, payload.optionId);
        return;
      }

      // Otherwise add a new block where it was dropped (screen pixels -> canvas coordinates).
      const point = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode(
        payload.category,
        { x: point.x - NODE_HALF_WIDTH, y: point.y - NODE_HALF_HEIGHT },
        payload.optionId,
      );
    },
    [endDrag, swapOption, screenToFlowPosition, addNode],
  );

  // ── Click / keyboard from the parts bin ──────────────────────
  const selected = nodes.find((n) => n.selected);

  const onPick = useCallback(
    (payload: DragPayload) => {
      const sel = nodesRef.current.find((n) => n.selected);
      if (sel && sel.data.category === payload.category) {
        swapOption(sel.id, payload.optionId);
        return;
      }
      // Add in the middle of the visible canvas, nudged so repeated clicks don't stack.
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const nudge = (clickAdds.current++ % 5) * 24;
      const point = screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      addNode(
        payload.category,
        { x: point.x - NODE_HALF_WIDTH + nudge, y: point.y - NODE_HALF_HEIGHT + nudge },
        payload.optionId,
      );
    },
    [swapOption, screenToFlowPosition, addNode],
  );

  // ── Inspector actions ────────────────────────────────────────
  const deselectAll = useCallback(() => {
    setNodes((nds) => nds.map((n) => (n.selected ? { ...n, selected: false } : n)));
  }, [setNodes]);

  /** Select one block and bring it into view (used by "Show block" in the warnings list). */
  const selectNode = useCallback(
    (id: string) => {
      setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === id })));
      void fitView({ nodes: [{ id }], duration: 300, maxZoom: 1 });
    },
    [setNodes, fitView],
  );

  const deleteNode = useCallback(
    (id: string) => void deleteElements({ nodes: [{ id }] }),
    [deleteElements],
  );

  // ── Presets, saving, import/export (top bar) ─────────────────
  /** Replace the whole canvas (undoable), then zoom to fit once blocks are measured. */
  const applyMap = useCallback(
    (state: MapState, name: string) => {
      takeSnapshot();
      setNodes(state.nodes);
      setEdges(state.edges);
      setSwaps(state.swaps);
      setNeeds(state.needs);
      setPresetId(state.presetId);
      setMapName(name);
      // Keep new swap ids above any loaded ones, so list keys stay unique.
      swapIds.current = Math.max(swapIds.current, ...state.swaps.map((s) => s.id));
      void fitView({ duration: 300, maxZoom: 1 }); // React Flow waits for measurement
    },
    [takeSnapshot, setNodes, setEdges, fitView],
  );

  const loadPreset = useCallback(
    (id: PresetId) => {
      const preset = PRESET_BY_ID[id];
      applyMap(presetToMap(preset), preset.name);
      toast({ title: `Loaded: ${preset.name}`, description: preset.tagline });
    },
    [applyMap, toast],
  );

  // "Open this map in the builder" links from the demos arrive as /builder?preset=booking.
  // Read once on arrival, then drop it from the address so a refresh keeps the user's edits.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("preset");
    if (id && Object.hasOwn(PRESET_BY_ID, id)) {
      window.history.replaceState(null, "", "/builder");
      // Syncing from an outside system (the address bar) once on arrival is what effects are
      // for. The page is prerendered without it, so it can't be the initial state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadPreset(id as PresetId);
    }
  }, [loadPreset]);

  const tidy = useCallback(() => {
    takeSnapshot();
    setNodes((nds) => tidyLayout(nds, edges));
    void fitView({ duration: 300, maxZoom: 1 });
  }, [takeSnapshot, setNodes, edges, fitView]);

  const saveCurrent = useCallback(
    (name: string): string | null => {
      if (!name.trim()) return "Give the map a name.";
      const result = saveMap(toSavedMap(current, name));
      if (!result.ok) return result.error;
      setMapName(name.trim());
      toast({
        tone: "success",
        title: "Map saved",
        description: `Saved as “${name.trim()}” in this browser.`,
      });
      return null;
    },
    [current, toast],
  );

  const loadSaved = useCallback(
    (map: SavedMap) => {
      applyMap(fromSavedMap(map), map.name);
      toast({ title: `Loaded: ${map.name}` });
    },
    [applyMap, toast],
  );

  const exportMap = useCallback(() => {
    const file = toSavedMap(current, mapName);
    downloadText(
      `${slugify(mapName) || "map"}.map.json`,
      JSON.stringify(file, null, 2),
      "application/json",
    );
  }, [current, mapName]);

  const importFile = useCallback(
    async (file: File) => {
      if (file.size > 1_000_000) {
        toast({ tone: "bad", title: "Import failed", description: "That file is over 1 MB." });
        return;
      }
      const result = parseMapFile(await file.text());
      if (!result.ok) {
        toast({ tone: "bad", title: "Import failed", description: result.error });
        return;
      }
      applyMap(fromSavedMap(result.map), result.map.name);
      toast({ tone: "success", title: `Imported: ${result.map.name}` });
    },
    [applyMap, toast],
  );

  const resetMap = useCallback(() => {
    applyMap(
      { nodes: STARTER_NODES, edges: STARTER_EDGES, swaps: [], needs: [], presetId: null },
      "Untitled map",
    );
    toast({ title: "Map reset", description: "Changed your mind? Undo with Ctrl+Z." });
  }, [applyMap, toast]);

  const contextValue = useMemo<BuilderContextValue>(
    () => ({ swapOption, dragging, hoverNodeId, findingsByNode: byNode, readOnly }),
    [swapOption, dragging, hoverNodeId, byNode, readOnly],
  );

  const viewOnly = useCallback(
    () =>
      toast({
        title: "View only on small screens",
        description: "Open the builder on a laptop to swap and delete blocks.",
      }),
    [toast],
  );

  return (
    <BuilderContext value={contextValue}>
      <TopBar
        mapName={mapName}
        presetId={presetId}
        onLoadPreset={loadPreset}
        onTidy={tidy}
        onSave={saveCurrent}
        onLoadSaved={loadSaved}
        onExport={exportMap}
        onImportFile={(file) => void importFile(file)}
        onReset={resetMap}
      />
      {readOnly && (
        <p role="note" className="border-b-3 border-ink bg-yellow px-4 py-2">
          <strong>Best on a laptop.</strong> On this screen the map is view only: pick a preset
          above, drag to pan, pinch to zoom, and tap a block to read its tradeoffs.
        </p>
      )}
      <div className="flex flex-1 flex-col md:flex-row">
        {!readOnly && (
          <PartsBin
            onPick={onPick}
            onDragStart={setDragging}
            onDragEnd={endDrag}
            selectedCategory={selected?.data.category ?? null}
          />
        )}

        <div
          ref={canvasRef}
          className="relative min-h-130 flex-1"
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
              onNodeDragStart={takeSnapshot}
              onBeforeDelete={onBeforeDelete}
              isValidConnection={isValidConnection}
              nodeTypes={nodeTypes}
              defaultEdgeOptions={defaultEdgeOptions}
              deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
              nodesDraggable={!readOnly}
              nodesConnectable={!readOnly}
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
              <Panel position="top-left">
                <MapToolbar
                  swaps={swaps}
                  findings={findings}
                  needs={needs}
                  options={mapOptions}
                  canUndo={canUndo}
                  canRedo={canRedo}
                  onUndo={undo}
                  onRedo={redo}
                  onToggleNeed={toggleNeed}
                  onSelectNode={selectNode}
                />
              </Panel>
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
              <Panel position="top-right" className="max-lg:hidden">
                <p className="max-w-64 border-3 border-ink bg-surface px-3 py-2 text-xs">
                  Drag from a <strong>right</strong> handle to a <strong>left</strong> handle to
                  connect. Select + <kbd className="font-bold">Delete</kbd> removes. Ctrl+Z undoes.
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
                <Button variant="ghost" onClick={resetMap}>
                  Start with Frontend → Backend → Database
                </Button>
              </Card>
            </div>
          )}
        </div>

        {selected && (
          <Inspector
            node={selected}
            swaps={swaps}
            findings={byNode[selected.id] ?? []}
            mapFindings={mapFindings}
            mapOptions={mapOptions}
            presetId={presetId}
            onSwap={readOnly ? viewOnly : swapOption}
            onDelete={readOnly ? viewOnly : deleteNode}
            onClose={deselectAll}
          />
        )}
      </div>
    </BuilderContext>
  );
}

/**
 * The whole builder. ReactFlowProvider shares the canvas state, so components
 * outside <ReactFlow> (parts bin, inspector, drop handler) can use useReactFlow().
 */
export function Builder() {
  return (
    <ReactFlowProvider>
      <BuilderCanvas />
    </ReactFlowProvider>
  );
}
