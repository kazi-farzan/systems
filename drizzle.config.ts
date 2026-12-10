/**
 * drizzle-kit settings: where the table definitions live, where migration files go,
 * and which database to apply them to. Used by `npm run db:generate` / `db:migrate`.
 */
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so it loads .env.local itself.
config({ path: ".env.local", quiet: true });

const url = process.env.DATABASE_URL;
if (!url)
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local and fill it in.");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  // The DIRECT (unpooled) connection: schema changes want one plain session.
  dbCredentials: { url },
  // TypeScript uses camelCase (startsAt); the database uses snake_case (starts_at).
  casing: "snake_case",
  // Only manage our own Postgres schemas, never anything else in the database.
  schemaFilter: ["booking", "crm", "guard", "saas", "shop"],
  strict: true,
  verbose: true,
});
