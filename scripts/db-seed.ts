/**
 * npm run db:seed            fill every demo schema with fresh fake data
 * npm run db:seed booking    just one demo
 * npm run db:reset           same thing (seeding always wipes first), named for clarity
 *
 * Runs outside Next.js, so it loads .env.local itself.
 */
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

async function main() {
  // Imported after dotenv so the database client sees the connection string.
  const { getDb } = await import("@/db");
  const { DEMO_SEEDS, isDemoName } = await import("@/db/seed");

  const wanted = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const names = wanted.length > 0 ? wanted : Object.keys(DEMO_SEEDS);
  const db = getDb();

  for (const name of names) {
    if (!isDemoName(name)) {
      console.error(`Unknown demo "${name}". Known: ${Object.keys(DEMO_SEEDS).join(", ")}`);
      process.exit(1);
    }
    const started = Date.now();
    const counts = await DEMO_SEEDS[name](db);
    const summary = Object.entries(counts)
      .map(([table, n]) => `${n} ${table}`)
      .join(", ");
    console.log(`${name}: ${summary} (${Date.now() - started} ms)`);
  }
}

main().catch((err: Error) => {
  console.error("Seeding failed:", err.message);
  process.exit(1);
});
