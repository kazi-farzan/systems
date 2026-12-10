import type { Entity, Field } from "@/data/entities";

export type Dialect = "postgres" | "mysql";

/**
 * Words the database reserves for itself. A column called `order` would break
 * the SQL, so names on this list get quoted. Kept short: only words a business
 * table might plausibly use.
 */
const RESERVED = new Set([
  "all",
  "and",
  "check",
  "column",
  "default",
  "desc",
  "asc",
  "from",
  "group",
  "groups",
  "index",
  "key",
  "keys",
  "limit",
  "offset",
  "order",
  "primary",
  "range",
  "rank",
  "references",
  "rows",
  "select",
  "table",
  "to",
  "unique",
  "user",
  "where",
]);

/** Quote a table/column name only when it has to be. */
export function ident(name: string, dialect: Dialect): string {
  if (!RESERVED.has(name)) return name;
  return dialect === "postgres" ? `"${name}"` : `\`${name}\``;
}

/** A text value for SQL: 'it''s' (a single quote is escaped by doubling it). */
export function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/** The `DEFAULT ...` clause for a field, or "" if it has none. */
export function defaultClause(field: Field, dialect: Dialect): string {
  const d = field.default;
  if (d === undefined) return "";
  if (d === "now") {
    if (field.type === "date")
      return dialect === "postgres" ? "DEFAULT CURRENT_DATE" : "DEFAULT (CURRENT_DATE)";
    return dialect === "postgres" ? "DEFAULT now()" : "DEFAULT CURRENT_TIMESTAMP";
  }
  if (typeof d === "boolean") return `DEFAULT ${d ? "TRUE" : "FALSE"}`;
  if (typeof d === "number") return `DEFAULT ${d}`;
  return `DEFAULT ${sqlString(d)}`;
}

/** Does any table hold money? (Then the header explains the paise/cents convention.) */
export function hasMoney(entities: Entity[]): boolean {
  return entities.some((e) => e.fields.some((f) => f.type === "money"));
}

/** A `-- comment` line (or nothing when the text is empty). */
export function comment(text: string, indent = ""): string[] {
  return text ? [`${indent}-- ${text}`] : [];
}
