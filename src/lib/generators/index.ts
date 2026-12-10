import { CATEGORIES } from "@/data/categories";
import type { CatalogOption } from "@/data/catalog";
import { SAMPLE_ENTITIES } from "@/data/entities";
import { PRESET_BY_ID, type PresetId } from "@/data/presets";
import { dockerCompose, noDockerReason } from "./docker";
import { envExample } from "./env";
import { folderStructure } from "./folders";
import { nosqlSchema } from "./nosql-json";
import { postgresSchema } from "./sql-postgres";
import { mysqlSchema } from "./sql-mysql";
import { pick, type StarterFile, type StarterInput } from "./types";

export type { StarterFile } from "./types";

export type StarterFiles = {
  files: StarterFile[];
  /** True when no preset is loaded, so the schema uses the small example entities. */
  usingSample: boolean;
  /** When the map has two blocks of one kind, which ones the files used. */
  notes: string[];
};

const CATEGORY_ORDER = new Map(CATEGORIES.map((c, i) => [c.id, i]));
const SINGLE_CATEGORIES = ["frontend", "backend", "database"] as const;

function schemaFile(input: StarterInput): StarterFile {
  const base = { id: "schema" as const, categories: ["database" as const] };
  const db = pick(input, "database");
  if (!db) {
    return {
      ...base,
      filename: "schema.sql",
      language: "sql",
      description: "Database tables",
      skipped: "Add a Database block to generate a schema.",
    };
  }
  if (["postgresql", "neon", "supabase"].includes(db.id)) {
    return {
      ...base,
      filename: "schema.sql",
      language: "sql",
      description: `Tables in PostgreSQL SQL, for ${db.name}`,
      content: postgresSchema(input.entities, db, input.label),
    };
  }
  if (db.id === "mysql" || db.id === "mariadb") {
    return {
      ...base,
      filename: "schema.sql",
      language: "sql",
      description: `Tables in MySQL SQL, for ${db.name}`,
      content: mysqlSchema(input.entities, db, input.label),
    };
  }
  return {
    ...base,
    filename: "collections.json",
    language: "json",
    description: `${db.name} has no tables: this is the collection layout with example documents`,
    content: nosqlSchema(input.entities, db, input.label),
  };
}

/**
 * Generate every starter file for the map. Pure function: same map in, same text out.
 * `options` are the chosen options in map order.
 */
export function generateStarterFiles(
  options: CatalogOption[],
  presetId: PresetId | null,
): StarterFiles {
  const preset = presetId ? PRESET_BY_ID[presetId] : undefined;

  // Remove duplicates, then sort into parts-bin order (frontend, backend, database...).
  const unique = [...new Map(options.map((o) => [o.id, o])).values()];
  const sorted = unique.toSorted(
    (a, b) => (CATEGORY_ORDER.get(a.category) ?? 0) - (CATEGORY_ORDER.get(b.category) ?? 0),
  );

  // A project has one frontend, backend and database to scaffold, so extra ones are
  // set aside (with a note). Two payment or email services side by side are normal.
  const notes: string[] = [];
  const setAside = new Set<string>();
  for (const category of SINGLE_CATEGORIES) {
    const all = sorted.filter((o) => o.category === category);
    if (all.length > 1) {
      all.slice(1).forEach((o) => setAside.add(o.id));
      notes.push(
        `Your map has ${all.length} ${category} blocks (${all.map((o) => o.name).join(", ")}). The files use ${all[0].name}.`,
      );
    }
  }

  const input: StarterInput = {
    options: sorted.filter((o) => !setAside.has(o.id)),
    entities: preset?.entities ?? SAMPLE_ENTITIES,
    label: preset?.name ?? "Example",
  };

  const db = pick(input, "database");
  const compose = db ? dockerCompose(db) : null;
  const folders = folderStructure(input);

  const envBase = {
    id: "env",
    filename: ".env.example",
    language: "env",
    description: "Every key and setting your chosen services need, with placeholders",
    categories: [
      "auth",
      "payments",
      "storage",
      "email",
      "cache",
      "analytics",
      "hosting",
      "database",
    ],
  } as const;
  const foldersBase = {
    id: "folders",
    filename: "folder-structure.txt",
    language: "text",
    description: "Where the code goes, for your frontend and backend",
    categories: ["frontend", "backend"],
  } as const;

  const files: StarterFile[] = [
    schemaFile(input),
    input.options.length > 0
      ? { ...envBase, content: envExample(input) }
      : { ...envBase, skipped: "Add blocks to the map to see the settings they need." },
    folders
      ? { ...foldersBase, content: folders }
      : {
          ...foldersBase,
          skipped: "Add a Frontend or Backend block to get a suggested folder structure.",
        },
    compose
      ? {
          id: "docker",
          filename: "docker-compose.yml",
          language: "yaml",
          description: `Runs ${db!.name} on your computer with one command`,
          categories: ["database", "hosting"],
          content: compose,
        }
      : {
          id: "docker",
          filename: "docker-compose.yml",
          language: "yaml",
          description: "A local database in Docker",
          categories: ["database", "hosting"],
          skipped: noDockerReason(db),
        },
  ];

  return { files, usingSample: !preset, notes };
}
