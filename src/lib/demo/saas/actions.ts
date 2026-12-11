"use server";
/**
 * Everything the SaaS dashboard WRITES. Each action: validate → rate limit → write.
 *
 * Changing plan never edits the old subscription's price. It ends the old one and
 * starts a new one, in ONE transaction, so MRR history stays true. The partial unique
 * index (one live subscription per account) makes sure there's never two at once.
 */
import { and, eq, ne, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { updateTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { saasAccounts, saasSubscriptions, saasUsers } from "@/db/schema";
import { seedSaas } from "@/db/seed/saas";
import {
  assertRoomFor,
  GuardError,
  rateLimit,
  toActionError,
  type ActionResult,
} from "@/lib/demo/guard";
import { fieldErrors, formObject, requiredText } from "@/lib/demo/validation";
import {
  COUNTRIES,
  PLAN_PRICES,
  PLANS,
  SAAS_LIMITS,
  SUB_STATUSES,
  currencyFor,
  type Plan,
  type SubStatus,
} from "./constants";

const write = () => rateLimit("saas-write", 20, 60);

const DB_MESSAGES = {
  users_email_unique: "Someone already uses that email. Each person can only be in one account.",
  subscriptions_one_live_per_account:
    "That account already has a live subscription. Refresh and try again.",
};

const countryCodes = COUNTRIES.map((c) => c.code) as [string, ...string[]];

const createSchema = z.object({
  name: requiredText(SAAS_LIMITS.name, "the company name"),
  country: z.enum(countryCodes, "Choose a country."),
  plan: z.enum(PLANS, "Choose a plan."),
  ownerName: requiredText(SAAS_LIMITS.name, "the owner's name"),
  ownerEmail: z
    .string()
    .trim()
    .max(SAAS_LIMITS.email, `Keep it under ${SAAS_LIMITS.email} characters.`)
    .pipe(z.email("That email doesn't look right.")),
});

export async function createAccount(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse(formObject(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;
  const db = getDb();

  try {
    await write();
    await assertRoomFor(saasAccounts, "accounts");
    await assertRoomFor(saasUsers, "users");
    await assertRoomFor(saasSubscriptions, "subscriptions");

    const accountId = crypto.randomUUID();
    const currency = currencyFor(input.country);
    // Paid plans start with a free trial: not revenue until it turns active.
    const status: SubStatus = input.plan === "free" ? "active" : "trialing";
    await db.batch([
      db.insert(saasAccounts).values({ id: accountId, name: input.name, country: input.country }),
      db.insert(saasUsers).values({
        accountId,
        name: input.ownerName,
        email: input.ownerEmail.toLowerCase(),
        role: "owner",
      }),
      db.insert(saasSubscriptions).values({
        accountId,
        plan: input.plan,
        status,
        mrr: PLAN_PRICES[input.plan][currency],
        currency,
      }),
    ]);
  } catch (err) {
    return toActionError(err, DB_MESSAGES);
  }
  updateTag(DEMO_TAG.saas);
  return { ok: true, message: `${input.name} signed up.` };
}

const updateSchema = z.object({
  id: z.uuid(),
  name: requiredText(SAAS_LIMITS.name, "the company name"),
  plan: z.enum(PLANS, "Choose a plan."),
  status: z.enum(SUB_STATUSES, "Choose a status."),
});

export async function updateAccount(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse(formObject(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;
  const db = getDb();
  let message = "Account saved.";

  try {
    await write();
    const [account] = await db
      .select({ country: saasAccounts.country })
      .from(saasAccounts)
      .where(eq(saasAccounts.id, input.id));
    if (!account) throw new GuardError("That account no longer exists. It may have been reset.");
    const [current] = await db
      .select({ plan: saasSubscriptions.plan, status: saasSubscriptions.status })
      .from(saasSubscriptions)
      .where(
        and(eq(saasSubscriptions.accountId, input.id), ne(saasSubscriptions.status, "canceled")),
      );

    const endCurrent = db
      .update(saasSubscriptions)
      .set({ status: "canceled", canceledAt: sql`now()` })
      .where(
        and(eq(saasSubscriptions.accountId, input.id), ne(saasSubscriptions.status, "canceled")),
      );
    const statements: BatchItem<"pg">[] = [
      db.update(saasAccounts).set({ name: input.name }).where(eq(saasAccounts.id, input.id)),
    ];

    if (input.status === "canceled") {
      if (current) {
        statements.push(endCurrent);
        message = "Subscription canceled. The account and its history stay.";
      }
    } else if (!current || current.plan !== input.plan) {
      // A new plan = a new subscription row. The old one is kept, marked canceled.
      const currency = currencyFor(account.country);
      if (current) statements.push(endCurrent);
      else await assertRoomFor(saasSubscriptions, "subscriptions");
      statements.push(
        db.insert(saasSubscriptions).values({
          accountId: input.id,
          plan: input.plan as Plan,
          status: input.status,
          mrr: PLAN_PRICES[input.plan][currency],
          currency,
        }),
      );
      message = current
        ? `Moved from ${current.plan} to ${input.plan}.`
        : `Subscribed to ${input.plan}.`;
    } else if (current.status !== input.status) {
      statements.push(
        db
          .update(saasSubscriptions)
          .set({ status: input.status })
          .where(
            and(
              eq(saasSubscriptions.accountId, input.id),
              ne(saasSubscriptions.status, "canceled"),
            ),
          ),
      );
      message = `Subscription is now ${input.status.replace("_", " ")}.`;
    }
    await db.batch(statements as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
  } catch (err) {
    return toActionError(err, DB_MESSAGES);
  }
  updateTag(DEMO_TAG.saas);
  return { ok: true, message };
}

export async function deleteAccount(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    // Users, subscriptions and events go too (ON DELETE CASCADE).
    await getDb().delete(saasAccounts).where(eq(saasAccounts.id, id));
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.saas);
  return { ok: true, message: "Account deleted, with its users, subscriptions and events." };
}

export async function resetSaasDemo(): Promise<ActionResult> {
  try {
    await rateLimit("saas-reset", 3, 600);
    await seedSaas(getDb());
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.saas);
  return { ok: true, message: "Demo data reset: 90 days of signups and a month of activity." };
}
