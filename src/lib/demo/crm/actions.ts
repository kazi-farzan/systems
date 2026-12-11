"use server";
/**
 * Everything the CRM dashboard WRITES. Each action: validate → rate limit → write.
 */
import { eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { crmLeads } from "@/db/schema";
import { seedCrm } from "@/db/seed/crm";
import {
  assertRoomFor,
  GuardError,
  rateLimit,
  toActionError,
  type ActionResult,
} from "@/lib/demo/guard";
import { fieldErrors, formObject, moneyInput, requiredText } from "@/lib/demo/validation";
import { CRM_CURRENCIES, CRM_LIMITS, OWNERS, STAGES, STAGE_LABELS, type Stage } from "./constants";

// The board can fire many moves quickly (dragging cards around), so a bit more room.
const write = () => rateLimit("crm-write", 30, 60);

const leadSchema = z.object({
  title: requiredText(CRM_LIMITS.title, "a title"),
  // "" = no client yet (a prospect).
  clientId: z
    .string()
    .refine((v) => v === "" || z.uuid().safeParse(v).success, "Choose a client.")
    .transform((v) => v || null),
  stage: z.enum(STAGES, "Choose a stage."),
  value: moneyInput(100_000_000),
  currency: z.enum(CRM_CURRENCIES, "Choose a currency."),
  owner: z
    .string()
    .refine(
      (v) => v === "" || (OWNERS as readonly string[]).includes(v),
      "Choose someone from the team.",
    )
    .transform((v) => v || null),
});

export async function saveLead(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const raw = formObject(formData);
  const id = typeof raw.id === "string" && raw.id ? raw.id : null;
  if (id && !z.uuid().safeParse(id).success)
    return { ok: false, message: "That request wasn't valid." };
  const parsed = leadSchema.safeParse(raw);
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  try {
    await write();
    const db = getDb();
    if (id) {
      const updated = await db
        .update(crmLeads)
        .set({
          ...input,
          // Inside SET, "stage" still means the OLD value: only stamp a real move.
          stageChangedAt: sql`case when ${crmLeads.stage} <> ${input.stage} then now() else ${crmLeads.stageChangedAt} end`,
        })
        .where(eq(crmLeads.id, id))
        .returning({ id: crmLeads.id });
      if (updated.length === 0)
        throw new GuardError("That lead no longer exists. It may have been reset.");
    } else {
      await assertRoomFor(crmLeads, "leads");
      await db.insert(crmLeads).values(input);
    }
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.crm);
  return { ok: true, message: id ? "Lead saved." : "Lead added." };
}

/** A card dropped in another column. */
export async function moveLead(id: string, stage: Stage): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), stage: z.enum(STAGES) }).safeParse({ id, stage });
  if (!parsed.success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    const moved = await getDb()
      .update(crmLeads)
      // now() = the database's clock, the same one that stamped created_at.
      .set({ stage, stageChangedAt: sql`now()` })
      .where(eq(crmLeads.id, id))
      .returning({ id: crmLeads.id });
    if (moved.length === 0)
      throw new GuardError("That lead no longer exists. It may have been reset.");
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.crm);
  return { ok: true, message: `Moved to ${STAGE_LABELS[stage]}.` };
}

export async function deleteLead(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    await getDb().delete(crmLeads).where(eq(crmLeads.id, id));
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.crm);
  return { ok: true, message: "Lead deleted." };
}

export async function resetCrmDemo(): Promise<ActionResult> {
  try {
    await rateLimit("crm-reset", 3, 600);
    await seedCrm(getDb());
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.crm);
  return {
    ok: true,
    message: "Demo data reset: a fresh pipeline and a month of campaign results.",
  };
}
