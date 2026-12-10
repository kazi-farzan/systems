/**
 * The database client. Server-side only: the connection string never reaches the browser
 * (it has no NEXT_PUBLIC_ prefix, so Next.js refuses to bundle it into client code).
 *
 * neon-http sends each query as one HTTPS request: no connection to keep open,
 * which suits Vercel's short-lived serverless functions. `db.batch([...])` runs
 * several statements as one transaction (all succeed, or none do).
 */
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  // Prefer the pooled string in the app; fall back to the direct one.
  const url = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local and fill it in.");
  }
  return drizzle({ client: neon(url), schema, casing: "snake_case" });
}

export type Db = ReturnType<typeof createDb>;

let instance: Db | undefined;

/** Created on first use, so importing this file never needs the env var. */
export function getDb(): Db {
  instance ??= createDb();
  return instance;
}
