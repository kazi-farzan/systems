/**
 * GET /api/cron/reset: called once a day by Vercel Cron (see vercel.json).
 * Resets every demo and clears old rate-limit counters.
 *
 * Vercel sends "Authorization: Bearer <CRON_SECRET>" with each cron request.
 * Anyone else calling this URL gets 401, so strangers can't trigger resets.
 */
import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { DEMO_SEEDS, type DemoName } from "@/db/seed";
import { DEMO_TAG } from "@/lib/demo/cache";
import { pruneRateLimits } from "@/lib/demo/guard";

export const maxDuration = 60;

/** Compare secrets in constant time, so response timing leaks nothing about the secret. */
function authorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function GET(request: Request) {
  if (!authorized(request.headers.get("authorization"))) {
    return Response.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }
  const db = getDb();
  const results: Record<string, unknown> = {};
  for (const name of Object.keys(DEMO_SEEDS) as DemoName[]) {
    try {
      results[name] = await DEMO_SEEDS[name](db);
      revalidateTag(DEMO_TAG[name], { expire: 0 }); // the cached reads are now wrong
    } catch (err) {
      // One broken demo shouldn't stop the others from resetting.
      console.error(`Cron reset failed for ${name}`, err);
      results[name] = "failed";
    }
  }
  await pruneRateLimits();
  return Response.json({ ok: true, results });
}
