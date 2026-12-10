import type { CatalogOption } from "@/data/catalog";
import type { Entity, Field } from "@/data/entities";
import { inDependencyOrder, singular } from "./types";

type Flavour = "mongodb" | "firestore";

const PEOPLE = /staff|customer|user|contact|member|lead|client/;

/** A fake but plausible id per collection, so example links point at each other. */
function exampleId(entityIndex: number, flavour: Flavour, entityName: string): string {
  if (flavour === "firestore") return `${singular(entityName).replace(/_/g, "-")}-001`;
  // MongoDB ObjectIds are 24 hex characters.
  return `665f00000000000000000${(entityIndex + 1).toString(16).padStart(3, "0")}`;
}

function wrapId(id: string, flavour: Flavour): unknown {
  // Extended JSON: how mongoimport / Compass spell an ObjectId in a .json file.
  return flavour === "mongodb" ? { $oid: id } : id;
}

function wrapDate(iso: string, flavour: Flavour): unknown {
  return flavour === "mongodb" ? { $date: iso } : iso;
}

function exampleValue(
  entity: Entity,
  field: Field,
  flavour: Flavour,
  idFor: (entityName: string) => string,
): unknown {
  if (field.ref) return wrapId(idFor(field.ref), flavour);
  const name = field.name;
  switch (field.type) {
    case "id":
      return wrapId(idFor(entity.name), flavour);
    case "email":
      return "asha@example.com";
    case "text":
      if (name === "name")
        return PEOPLE.test(entity.name)
          ? "Asha Verma"
          : `Example ${singular(entity.name).replace(/_/g, " ")}`;
      if (name === "phone") return "+91 98765 43210";
      return `Example ${name.replace(/_/g, " ")}`;
    case "long_text":
      return "A longer description goes here.";
    case "int":
      return /minute/.test(name) ? 30 : 1;
    case "money":
      return typeof field.default === "number" ? field.default : 49900;
    case "bool":
      return typeof field.default === "boolean" ? field.default : true;
    case "date":
      return wrapDate("2026-01-15T00:00:00Z", flavour);
    case "timestamp":
      return wrapDate(
        name.startsWith("end") ? "2026-01-15T11:00:00Z" : "2026-01-15T10:30:00Z",
        flavour,
      );
    case "enum":
      return typeof field.default === "string" ? field.default : field.values?.[0];
    case "json":
      return { source: "web" };
  }
}

function describeField(field: Field, flavour: Flavour): string {
  const idType = flavour === "mongodb" ? "ObjectId" : "string (document id)";
  const base = (() => {
    if (field.ref) return `${idType} of a ${singular(field.ref)} in "${field.ref}"`;
    switch (field.type) {
      case "id":
        return idType;
      case "text":
      case "long_text":
        return "string";
      case "email":
        return "string (email)";
      case "int":
        return "integer";
      case "money":
        return "integer: smallest currency unit (49900 = 499.00)";
      case "bool":
        return "boolean";
      case "date":
      case "timestamp":
        return flavour === "mongodb" ? "Date" : "Timestamp";
      case "enum":
        return `one of: ${field.values?.join(", ")}`;
      case "json":
        return "object (free-form)";
    }
  })();
  const flags = [field.required && "required", field.unique && "unique"].filter(Boolean);
  return flags.length ? `${base}; ${flags.join(", ")}` : base;
}

function mongoIndexes(entity: Entity): string[] {
  const out: string[] = [];
  // A compound index on (staff_id, starts_at) already speeds up lookups by staff_id alone.
  const leadingUnique = new Set((entity.uniqueTogether ?? []).map((g) => g[0]));
  for (const f of entity.fields) {
    if (f.unique) out.push(`db.${entity.name}.createIndex({ ${f.name}: 1 }, { unique: true })`);
    else if (f.ref && !leadingUnique.has(f.name))
      out.push(`db.${entity.name}.createIndex({ ${f.name}: 1 })`);
  }
  for (const group of entity.uniqueTogether ?? []) {
    const keys = group.map((g) => `${g}: 1`).join(", ");
    out.push(`db.${entity.name}.createIndex({ ${keys} }, { unique: true })`);
  }
  return out;
}

export function nosqlSchema(entities: Entity[], db: CatalogOption, label: string): string {
  const flavour: Flavour = db.id === "firestore" ? "firestore" : "mongodb";
  const ordered = inDependencyOrder(entities);
  const ids = new Map(ordered.map((e, i) => [e.name, exampleId(i, flavour, e.name)]));
  const idFor = (name: string) => ids.get(name) ?? "unknown";

  const collections: Record<string, unknown> = {};
  for (const e of ordered) {
    const fields = flavour === "firestore" ? e.fields.filter((f) => f.name !== "id") : e.fields;
    const shape = Object.fromEntries(
      fields.map((f) => [
        flavour === "mongodb" && f.name === "id" ? "_id" : f.name,
        describeField(f, flavour),
      ]),
    );
    const example = Object.fromEntries(
      fields.map((f) => [
        flavour === "mongodb" && f.name === "id" ? "_id" : f.name,
        exampleValue(e, f, flavour, idFor),
      ]),
    );
    const entry: Record<string, unknown> = { description: e.description, fields: shape };
    if (flavour === "mongodb") {
      const indexes = mongoIndexes(e);
      if (indexes.length) entry.indexes = indexes;
      entry.example = example;
    } else {
      entry.path = `${e.name}/{${singular(e.name)}Id}`;
      if (e.uniqueTogether?.length) {
        entry.uniqueness = e.uniqueTogether.map(
          (g) =>
            `Firestore can't enforce "unique ${g.join(" + ")}". Build the document id from them ` +
            `(e.g. "${g.map((x) => `{${x}}`).join("_")}") and create it in a transaction, so a second write fails.`,
        );
      }
      entry.exampleId = idFor(e.name);
      entry.example = example;
    }
    collections[e.name] = entry;
  }

  const tips =
    flavour === "mongodb"
      ? [
          "There are no joins in the usual sense. If a screen always shows a booking WITH its customer's name, copy the name into the booking (denormalize) and accept updating it in two places.",
          "Run the `indexes` lines in mongosh once. Unique indexes are what stop duplicate emails or double bookings.",
          "Wrap multi-document changes (e.g. create order + order items) in a transaction (needs a replica set, which Atlas always has).",
          "Dates are real Date values, not strings: `$date` and `$oid` are how a .json file spells them.",
        ]
      : [
          "Collections hold documents; each document's id is its key in the path, not a field inside it.",
          "There are no joins. Copy the fields a screen needs into the document it reads (denormalize), or the page makes one request per row.",
          "Every query on 2+ fields with sorting needs a composite index. The error message links straight to creating it.",
          "Security Rules decide who can read and write each path. Start locked down: `allow read, write: if false;` then open up per collection.",
          "Timestamps are Firestore Timestamp values. They're written as ISO strings here only so the file stays plain JSON.",
        ];

  return (
    JSON.stringify(
      {
        $comment: `Collection layout for "${label}" in ${db.name}. Generated by System Map Builder: a starting point, not a final design.`,
        conventions: {
          money:
            "Whole numbers in the smallest unit (paise/cents), never decimals: 499.00 is stored as 49900.",
          times: "Stored in UTC; convert to local time only when showing it.",
        },
        collections,
        tips,
      },
      null,
      2,
    ) + "\n"
  );
}
