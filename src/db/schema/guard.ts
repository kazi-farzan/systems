/**
 * Tables that protect the public demos, shared by all four.
 * Lives in its own "guard" schema so a demo reset never touches it.
 */
import { integer, pgSchema, timestamp, varchar } from "drizzle-orm/pg-core";

export const guardSchema = pgSchema("guard");

/**
 * Rate limiting: one row per visitor + action, counting requests in the current window.
 * The visitor is a one-way hash of their IP address, so no raw IPs are stored.
 */
export const rateLimits = guardSchema.table("rate_limits", {
  key: varchar({ length: 120 }).primaryKey(),
  windowStart: timestamp({ withTimezone: true }).notNull(),
  count: integer().notNull(),
});
