import { OPTION_BY_ID } from "../catalog";
import { booking } from "./booking";
import { crm } from "./crm";
import { ecommerce } from "./ecommerce";
import { saas } from "./saas";
import type { Preset, PresetId } from "./types";

export type { Preset, PresetId } from "./types";

export const PRESETS: Preset[] = [ecommerce, booking, saas, crm];

/** Fail the build loudly if a preset has a typo, instead of shipping a broken map. */
function validate(p: Preset): void {
  const keys = new Set(p.blocks.map((b) => b.key));
  for (const b of p.blocks) {
    const option = OPTION_BY_ID[b.optionId];
    if (!option) throw new Error(`Preset ${p.id}: unknown option "${b.optionId}"`);
    if (option.category !== b.category)
      throw new Error(`Preset ${p.id}: "${b.optionId}" is not a ${b.category} option`);
  }
  for (const [from, to] of p.connections) {
    if (!keys.has(from) || !keys.has(to))
      throw new Error(`Preset ${p.id}: connection ${from} -> ${to} uses an unknown block`);
  }
  const entityNames = new Set(p.entities.map((e) => e.name));
  for (const e of p.entities) {
    const fieldNames = new Set(e.fields.map((f) => f.name));
    for (const f of e.fields) {
      if (f.ref && !entityNames.has(f.ref))
        throw new Error(`Preset ${p.id}: ${e.name}.${f.name} refers to unknown "${f.ref}"`);
    }
    for (const group of e.uniqueTogether ?? []) {
      for (const name of group) {
        if (!fieldNames.has(name))
          throw new Error(`Preset ${p.id}: ${e.name} unique group uses unknown field "${name}"`);
      }
    }
  }
}
PRESETS.forEach(validate);

export const PRESET_BY_ID = Object.fromEntries(PRESETS.map((p) => [p.id, p])) as Record<
  PresetId,
  Preset
>;
