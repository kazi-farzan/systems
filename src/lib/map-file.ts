import { z } from "zod";
import type { MapEdge, SlotNode, SwapEntry } from "@/components/builder/types";
import { CATEGORIES, type CategoryId } from "@/data/categories";
import { OPTION_BY_ID } from "@/data/catalog";
import { NEEDS, type NeedId } from "@/data/needs";
import { PRESETS, type Preset, type PresetId } from "@/data/presets";
import { tidyLayout } from "./layout";

/*
 * THE MAP FILE FORMAT, used for localStorage saves and .json export/import.
 * Anything read back in (a file, or browser storage) is untrusted, so it's
 * checked with Zod before the builder touches it.
 */

export const MAP_FILE_APP = "systems-map-builder";
export const MAP_FILE_VERSION = 1;

// Limits keep a huge or hostile file from freezing the browser.
const MAX_NODES = 200;
const MAX_EDGES = 500;
const MAX_SWAPS = 1000;

const categoryIds = CATEGORIES.map((c) => c.id) as [CategoryId, ...CategoryId[]];
const needIds = NEEDS.map((n) => n.id) as [NeedId, ...NeedId[]];
const presetIds = PRESETS.map((p) => p.id) as [PresetId, ...PresetId[]];

const id = z.string().min(1).max(100);

const NodeSchema = z.object({
  id,
  category: z.enum(categoryIds),
  optionId: z.string().max(60).nullable(),
  position: z.object({ x: z.number(), y: z.number() }),
});

const EdgeSchema = z.object({ id, source: id, target: id });

const SwapSchema = z.object({
  id: z.number().int(),
  nodeId: id,
  category: z.enum(categoryIds),
  from: z.string().max(60).nullable(),
  to: z.string().max(60),
  at: z.number(),
});

export const SavedMapSchema = z
  .object({
    app: z.literal(MAP_FILE_APP),
    version: z.literal(MAP_FILE_VERSION),
    name: z.string().trim().min(1, "The map needs a name.").max(80),
    savedAt: z.string().max(40),
    presetId: z.enum(presetIds).nullable(),
    needs: z.array(z.enum(needIds)).max(needIds.length),
    nodes: z.array(NodeSchema).max(MAX_NODES, `A map can have at most ${MAX_NODES} blocks.`),
    edges: z.array(EdgeSchema).max(MAX_EDGES, `A map can have at most ${MAX_EDGES} arrows.`),
    swaps: z.array(SwapSchema).max(MAX_SWAPS, `A map can keep at most ${MAX_SWAPS} swaps.`),
  })
  // Checks that involve more than one field at a time.
  .superRefine((map, ctx) => {
    const nodeIds = new Set<string>();
    map.nodes.forEach((n, i) => {
      if (nodeIds.has(n.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate block id "${n.id}".`,
          path: ["nodes", i],
        });
      }
      nodeIds.add(n.id);
      if (n.optionId !== null) {
        const option = OPTION_BY_ID[n.optionId];
        if (!option || option.category !== n.category) {
          ctx.addIssue({
            code: "custom",
            message: `"${n.optionId}" isn't a known ${n.category} option.`,
            path: ["nodes", i, "optionId"],
          });
        }
      }
    });
    map.edges.forEach((e, i) => {
      if (!nodeIds.has(e.source) || !nodeIds.has(e.target)) {
        ctx.addIssue({
          code: "custom",
          message: "An arrow points to a block that doesn't exist.",
          path: ["edges", i],
        });
      }
    });
  });

export type SavedMap = z.infer<typeof SavedMapSchema>;

/** The builder's live state, in the shape the conversions below need. */
export type MapState = {
  nodes: SlotNode[];
  edges: MapEdge[];
  swaps: SwapEntry[];
  needs: NeedId[];
  presetId: PresetId | null;
};

/** Live builder state -> file format (drops UI-only details like selection). */
export function toSavedMap(state: MapState, name: string): SavedMap {
  return {
    app: MAP_FILE_APP,
    version: MAP_FILE_VERSION,
    name: name.trim(),
    savedAt: new Date().toISOString(),
    presetId: state.presetId,
    needs: state.needs,
    nodes: state.nodes.map((n) => ({
      id: n.id,
      category: n.data.category,
      optionId: n.data.optionId,
      position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
    })),
    edges: state.edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
    swaps: state.swaps,
  };
}

/** File format -> live builder state. */
export function fromSavedMap(map: SavedMap): MapState {
  return {
    presetId: map.presetId,
    needs: map.needs,
    swaps: map.swaps,
    nodes: map.nodes.map((n) => ({
      id: n.id,
      type: "slot",
      position: n.position,
      data: { category: n.category, optionId: n.optionId },
    })),
    edges: map.edges.map((e) => ({ id: e.id, source: e.source, target: e.target })),
  };
}

/** A preset -> live builder state, laid out automatically. */
export function presetToMap(preset: Preset): MapState {
  const idFor = (key: string) => `${preset.id}-${key}`;
  const nodes: SlotNode[] = preset.blocks.map((b) => ({
    id: idFor(b.key),
    type: "slot",
    position: { x: 0, y: 0 },
    data: { category: b.category, optionId: b.optionId },
  }));
  const edges: MapEdge[] = preset.connections.map(([from, to]) => ({
    id: `e-${idFor(from)}-${idFor(to)}`,
    source: idFor(from),
    target: idFor(to),
  }));
  return {
    presetId: preset.id,
    needs: [...preset.needs],
    swaps: [],
    nodes: tidyLayout(nodes, edges),
    edges,
  };
}

/** Read an imported file's text. Returns the map, or a plain-language error. */
export function parseMapFile(
  text: string,
): { ok: true; map: SavedMap } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file isn't valid JSON." };
  }
  const result = SavedMapSchema.safeParse(raw);
  if (result.success) return { ok: true, map: result.data };
  const first = result.error.issues[0];
  if (first?.path[0] === "app" || first?.path[0] === "version") {
    return {
      ok: false,
      error: "That file isn't a System Map Builder map (or is from a newer version).",
    };
  }
  const where = first?.path.length ? ` (at ${first.path.join(".")})` : "";
  return { ok: false, error: `${first?.message ?? "Invalid map file."}${where}` };
}
