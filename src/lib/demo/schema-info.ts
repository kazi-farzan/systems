/**
 * Reads a demo's ACTUAL table definitions from the live database (not from our code),
 * for the "How this works" panel. Postgres describes itself in two catalogs:
 *   information_schema.columns: every column, its type, nullability and default
 *   pg_constraint:              every rule (primary key, foreign key, check, exclusion)
 *   pg_indexes:                 unique indexes that aren't constraints (e.g. partial ones)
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
  const [columns, constraints, uniqueIndexes] = await Promise.all([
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
        -- Postgres 18 also lists each NOT NULL as a constraint ('n'); the Required
        -- column already shows those.
        and con.contype <> 'n'
      order by rel.relname, con.contype, con.conname`),
    // A unique index with a WHERE clause ("one live subscription per account") is a
    // rule too, but Postgres lists it as an index, not a constraint.
    db.execute<{ table_name: string; name: string; definition: string }>(sql`
      select tablename as table_name, indexname as name, indexdef as definition
      from pg_indexes i
      where schemaname = ${schema}
        and indexdef like 'CREATE UNIQUE INDEX%'
        and not exists (
          select 1 from pg_constraint c
          join pg_namespace n on n.oid = c.connamespace
          where c.conname = i.indexname and n.nspname = ${schema}
        )
      order by tablename, indexname`),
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
  for (const k of [...constraints.rows, ...uniqueIndexes.rows]) {
    tables.get(k.table_name)?.constraints.push({ name: k.name, definition: k.definition });
  }
  return [...tables.values()];
}
