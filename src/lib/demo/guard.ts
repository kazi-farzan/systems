/**
 * Guardrails for the public demos. Anyone on the internet can use these forms,
 * so every write goes through three checks:
 *   1. rate limit: at most N writes per visitor per minute
 *   2. row cap:    a table never grows past MAX_ROWS (the demo stays small and free)
 *   3. validation: text lengths etc. (Zod schemas, next to each action)
 */
import "server-only";
import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import type { PgTable } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export const MAX_ROWS = 500;

/** What every demo action returns to its form. */
export type ActionResult = {
  ok: boolean;
  message: string;
  /** Per-field problems, e.g. { customerName: "Too long" }. */
  fieldErrors?: Record<string, string>;
};

export class GuardError extends Error {}

/** A one-way hash of the visitor's IP: enough to count requests, useless to anyone else. */
async function visitorId(): Promise<string> {
  const h = await headers();
  // On Vercel, x-forwarded-for is "client, proxy1, ...": the first entry is the visitor.
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  const salt = process.env.CRON_SECRET ?? "dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Counts this visitor's requests for `action` in a fixed window. One atomic SQL
 * statement (insert, or bump the counter), so two requests at once can't both slip
 * through. Stored in Postgres because serverless functions don't share memory.
 */
export async function rateLimit(action: string, limit: number, windowSeconds: number) {
  const key = `${action}:${await visitorId()}`;
  const windowStart = sql`to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds})`;
  const [row] = await getDb()
    .insert(rateLimits)
    .values({ key, windowStart: sql`${windowStart}` as unknown as Date, count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        // Same window → add one. A new window → start again at 1.
        count: sql`case when ${rateLimits.windowStart} = excluded.window_start then ${rateLimits.count} + 1 else 1 end`,
        windowStart: sql`excluded.window_start`,
      },
    })
    .returning({ count: rateLimits.count });

  if (row.count > limit) {
    throw new GuardError(
      `Slow down a little: this demo allows ${limit} changes per ${windowSeconds < 120 ? `${windowSeconds} seconds` : `${windowSeconds / 60} minutes`}. Try again shortly.`,
    );
  }
}

/** Refuse new rows once a demo table is full. */
export async function assertRoomFor(table: PgTable, label: string) {
  const n = await getDb().$count(table);
  if (n >= MAX_ROWS) {
    throw new GuardError(
      `This demo already has ${MAX_ROWS} ${label}, its limit. Press "Reset demo data" to start fresh.`,
    );
  }
}

/** Delete rate-limit rows older than a day (run by the daily cron job). */
export async function pruneRateLimits() {
  await getDb()
    .delete(rateLimits)
    .where(sql`${rateLimits.windowStart} < now() - interval '1 day'`);
}

/**
 * Turn any thrown error into a message that's safe to show a visitor.
 * Database errors can contain internals, so only known ones are explained.
 * `messages` adds friendly text per constraint name (e.g. "products_stock_check")
 * or per Postgres error code (e.g. "23505" = a unique value already exists).
 */
export function toActionError(err: unknown, messages: Record<string, string> = {}): ActionResult {
  if (err instanceof GuardError) return { ok: false, message: err.message };
  const { code, constraint } = pgErrorInfo(err);
  const known = (constraint && messages[constraint]) || (code && messages[code]);
  if (known) return { ok: false, message: known };
  if (code === "23P01") {
    return {
      ok: false,
      message: "That staff member is already booked at that time. Pick another time or person.",
    };
  }
  if (code === "23503")
    return {
      ok: false,
      message: "Something it refers to no longer exists. Refresh and try again.",
    };
  if (code === "23505")
    return { ok: false, message: "That already exists. Use a different value." };
  console.error(err);
  return { ok: false, message: "Something went wrong on our side. Please try again." };
}

/**
 * Postgres error details hide inside Drizzle's wrapper error (`cause`):
 * `code` says what kind of rule broke, `constraint` says which one.
 */
export function pgErrorInfo(err: unknown): { code?: string; constraint?: string } {
  let current: unknown = err;
  for (let depth = 0; current && depth < 5; depth++) {
    const { code, constraint } = current as { code?: unknown; constraint?: unknown };
    if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) {
      return { code, constraint: typeof constraint === "string" ? constraint : undefined };
    }
    current = (current as { cause?: unknown }).cause;
  }
  return {};
}
