import type { CategoryId } from "../categories";
import type { Entity } from "../entities";
import type { NeedId } from "../needs";

export type PresetId = "ecommerce" | "booking" | "saas" | "crm";

/**
 * A ready-made starting map for a common kind of client.
 * Positions are not stored: the builder lays blocks out automatically (dagre),
 * so every preset is tidy and consistent.
 */
export type Preset = {
  id: PresetId;
  name: string;
  /** One line for the picker. */
  tagline: string;
  /** The matching live demo (Phases 7-8). */
  demo: { href: string; label: string };
  needs: NeedId[];
  /** The business data; used by the schema generator (Phase 6). */
  entities: Entity[];
  /** `key` is local to the preset, used by `connections`. */
  blocks: { key: string; category: CategoryId; optionId: string }[];
  /** Arrows, as [from key, to key]: data and requests flow from -> to. */
  connections: [from: string, to: string][];
};
