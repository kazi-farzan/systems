/**
 * npm run db:check: confirms .env.local can reach the database.
 * Prints the Postgres version and database name only, never the connection string.
 */
import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";

config({ path: ".env.local", quiet: true });

async function main() {
  for (const name of ["DATABASE_URL", "DATABASE_URL_POOLED"] as const) {
    const url = process.env[name];
    if (!url) {
      console.log(`${name}: missing from .env.local`);
      continue;
    }
    const sql = neon(url);
    const started = Date.now();
    const [row] = await sql`select version() as version, current_database() as db`;
    const version = String(row.version).split(" ").slice(0, 2).join(" ");
    console.log(`${name}: connected to "${row.db}" (${version}) in ${Date.now() - started} ms`);
  }
}

main().catch((err: Error) => {
  // Error messages can echo the host, but never the password.
  console.error("Could not connect:", err.message);
  process.exit(1);
});
