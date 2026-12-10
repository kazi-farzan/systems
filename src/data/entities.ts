/**
 * ENTITIES: the kinds of record a business keeps (products, orders, bookings...).
 * Written once, database-neutral. Phase 6's generators turn them into
 * Postgres SQL, MySQL SQL, or a NoSQL collection layout.
 */

export type FieldType =
  | "id" // primary key (generator picks UUID or auto-increment per database)
  | "text" // short text, e.g. a name
  | "long_text" // paragraphs
  | "email"
  | "int"
  | "money" // integer in the smallest unit (paise, cents) to avoid rounding errors
  | "bool"
  | "date" // calendar day
  | "timestamp" // date + time, stored in UTC
  | "enum" // one of `values`
  | "json"; // free-form structured data

export type Field = {
  name: string;
  type: FieldType;
  /** Required = NOT NULL. */
  required?: boolean;
  unique?: boolean;
  /** Foreign key: the entity (table) this field points to. */
  ref?: string;
  /** Allowed values for an enum. */
  values?: string[];
  /** Default value: "now" for timestamps, or a literal. */
  default?: string | number | boolean;
};

export type Entity = {
  /** Table / collection name: snake_case plural. */
  name: string;
  description: string;
  fields: Field[];
  /** Combinations that must be unique together, e.g. one booking per staff member per start time. */
  uniqueTogether?: string[][];
};

// Shared field helpers so entities stay short and consistent.
export const idField: Field = { name: "id", type: "id", required: true };
export const createdAt: Field = {
  name: "created_at",
  type: "timestamp",
  required: true,
  default: "now",
};
export const currency: Field = {
  name: "currency",
  type: "enum",
  values: ["INR", "USD"],
  required: true,
  default: "INR",
};
export const ref = (name: string, entity: string, required = true): Field => ({
  name,
  type: "id",
  ref: entity,
  required,
});

/**
 * Used by the starter files when the map didn't come from a preset:
 * a tiny, generic example so the schema still shows the dialect differences.
 */
export const SAMPLE_ENTITIES: Entity[] = [
  {
    name: "users",
    description: "People who sign in",
    fields: [
      idField,
      { name: "email", type: "email", required: true, unique: true },
      { name: "name", type: "text" },
      createdAt,
    ],
  },
  {
    name: "projects",
    description: "Something a user owns (rename it to fit the business)",
    fields: [
      idField,
      ref("owner_id", "users"),
      { name: "title", type: "text", required: true },
      { name: "notes", type: "long_text" },
      {
        name: "status",
        type: "enum",
        values: ["active", "archived"],
        required: true,
        default: "active",
      },
      createdAt,
    ],
  },
];
