/**
 * Reads a demo's ACTUAL table definitions from the live database (not from our code),
 * for the "How this works" panel. Postgres describes itself in two catalogs:
 *   information_schema.columns: every column, its type, nullability and default
 *   pg_constraint:              every rule (primary key, foreign key, check, exclusion)
 */
import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export type TableInfo = {
  name: string;
  columns: { name: string; type: string; nullable: boolean; default: string | null }[];
  constraints: { name: string; definition: string }[];
};

export async function getSchemaInfo(schema: string): Promise<TableInfo[]> {
  const db = getDb();
  const [columns, constraints] = await Promise.all([
    db.execute<{
      table_name: string;
      column_name: string;
      data_type: string;
      max_length: number | null;
      is_nullable: "YES" | "NO";
      column_default: string | null;
    }>(sql`
      select table_name, column_name, data_type, character_maximum_length as max_length,
             is_nullable, column_default
      from information_schema.columns
      where table_schema = ${schema}
      order by table_name, ordinal_position`),
    db.execute<{ table_name: string; name: string; definition: string }>(sql`
      select rel.relname as table_name, con.conname as name,
             pg_get_constraintdef(con.oid) as definition
      from pg_constraint con
      join pg_class rel on rel.oid = con.conrelid
      join pg_namespace ns on ns.oid = rel.relnamespace
      where ns.nspname = ${schema}
      order by rel.relname, con.contype, con.conname`),
  ]);

  const tables = new Map<string, TableInfo>();
  for (const c of columns.rows) {
    const table = tables.get(c.table_name) ?? { name: c.table_name, columns: [], constraints: [] };
    table.columns.push({
      name: c.column_name,
      type: c.max_length ? `${c.data_type}(${c.max_length})` : c.data_type,
      nullable: c.is_nullable === "YES",
      default: c.column_default,
    });
    tables.set(c.table_name, table);
  }
  for (const k of constraints.rows) {
    tables.get(k.table_name)?.constraints.push({ name: k.name, definition: k.definition });
  }
  return [...tables.values()];
}
