import type { CategoryId } from "@/data/categories";
import type { CatalogOption } from "@/data/catalog";
import type { Entity } from "@/data/entities";

/** Everything a generator may look at. */
export type StarterInput = {
  /** Options chosen on the map, in map order (duplicates removed). */
  options: CatalogOption[];
  /** The tables/collections to generate. */
  entities: Entity[];
  /** e.g. "Booking / appointments", or "Example" when no preset is loaded. */
  label: string;
};

export type FileLanguage = "sql" | "json" | "env" | "yaml" | "text";

type FileBase = {
  /** Stable id, used as a React key. */
  id: "schema" | "env" | "folders" | "docker";
  filename: string;
  /** One plain-language line: what this file is for. */
  description: string;
  language: FileLanguage;
  /** The blocks this file is mostly about, so the Inspector can list it first. */
  categories: readonly CategoryId[];
};

/**
 * A generated file, or a "not generated" entry with a reason.
 * The reason teaches as much as a file would ("Neon is hosted, so no Docker").
 */
export type StarterFile =
  | (FileBase & { content: string; skipped?: undefined })
  | (FileBase & { content?: undefined; skipped: string });

/** The first chosen option in a category (maps usually have one per slot). */
export function pick(input: StarterInput, category: CategoryId): CatalogOption | undefined {
  return input.options.find((o) => o.category === category);
}

/**
 * Tables must be created after the tables they point to (a booking needs the
 * services table to exist first). Orders entities so every `ref` comes earlier.
 */
export function inDependencyOrder(entities: Entity[]): Entity[] {
  const byName = new Map(entities.map((e) => [e.name, e]));
  const done = new Set<string>();
  const out: Entity[] = [];
  const visit = (e: Entity, path: Set<string>) => {
    if (done.has(e.name) || path.has(e.name)) return; // `path` stops loops (a → b → a)
    path.add(e.name);
    for (const f of e.fields) {
      const target = f.ref ? byName.get(f.ref) : undefined;
      if (target && target !== e) visit(target, path);
    }
    done.add(e.name);
    out.push(e);
  };
  entities.forEach((e) => visit(e, new Set()));
  return out;
}

/** "daily_metrics" → "daily_metric", "categories" → "category", "staff" → "staff". */
export function singular(name: string): string {
  if (name.endsWith("ies")) return name.slice(0, -3) + "y";
  if (name.endsWith("sses")) return name.slice(0, -2);
  if (name.endsWith("s") && !name.endsWith("ss")) return name.slice(0, -1);
  return name;
}

/** "order_items" → "OrderItem" (for class and file names). */
export function pascal(name: string): string {
  return singular(name)
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
}

/** Pad every string to the longest one, so columns line up in generated code. */
export function padder(names: string[]): (s: string) => string {
  const width = Math.max(0, ...names.map((n) => n.length));
  return (s) => s.padEnd(width);
}
