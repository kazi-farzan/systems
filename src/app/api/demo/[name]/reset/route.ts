/**
 * POST /api/demo/booking/reset: wipe one demo and refill it with fresh fake data.
 * Public (the demos are sandboxes), but rate-limited per visitor.
 * The dashboards' "Reset demo data" button does the same through a Server Action.
 */
import { revalidateTag } from "next/cache";
import { getDb } from "@/db";
import { DEMO_SEEDS, isDemoName } from "@/db/seed";
import { DEMO_TAG } from "@/lib/demo/cache";
import { GuardError, rateLimit, toActionError } from "@/lib/demo/guard";

export async function POST(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!isDemoName(name)) {
    return Response.json(
      { ok: false, message: `There's no demo called "${name}".` },
      { status: 404 },
    );
  }
  try {
    await rateLimit(`${name}-reset`, 3, 600);
    const counts = await DEMO_SEEDS[name](getDb());
    revalidateTag(DEMO_TAG[name], { expire: 0 }); // the cached reads are now wrong
    return Response.json({ ok: true, message: `${name} demo reset.`, counts });
  } catch (err) {
    // 429 = "too many requests" (the rate limit); anything else is our fault: 500.
    return Response.json(toActionError(err), { status: err instanceof GuardError ? 429 : 500 });
  }
}
