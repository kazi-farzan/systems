/**
 * Everything the SaaS dashboard READS. Server only.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import {
  asc,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  ne,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { QueryBuilder } from "drizzle-orm/pg-core";
import { getDb } from "@/db";
import { saasAccounts, saasEvents, saasSubscriptions, saasUsers } from "@/db/schema";
import type { TableQuery } from "@/lib/demo/params";
import { addDays, dayKey } from "@/lib/demo/time";
import { MRR_STATUSES, PLANS, type Plan, type SaasCurrency, type SubStatus } from "./constants";

const DAY_MS = 24 * 60 * 60_000;
const istDay = (column: typeof saasAccounts.createdAt | typeof saasEvents.occurredAt) =>
  sql<string>`to_char(${column} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;

/** The live subscription of each account (canceled ones are history). */
const live = ne(saasSubscriptions.status, "canceled");

export async function getSaasStats() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.saas);
  const now = new Date(); // inside the cache: "now" is when this entry was filled
  const db = getDb();
  const today = dayKey(now);
  const firstDay = addDays(today, -29);
  const since = new Date(now.getTime() - 30 * DAY_MS);
  const signupDay = istDay(saasAccounts.createdAt);
  const eventDay = istDay(saasEvents.occurredAt);

  const [mrrRows, planRows, signupRows, activeRows, [weekly], [{ accounts }]] = await Promise.all([
    db
      .select({
        currency: saasSubscriptions.currency,
        mrr: sum(saasSubscriptions.mrr).mapWith(Number),
        n: count(),
      })
      .from(saasSubscriptions)
      .where(inArray(saasSubscriptions.status, MRR_STATUSES))
      .groupBy(saasSubscriptions.currency),
    db
      .select({ plan: saasSubscriptions.plan, status: saasSubscriptions.status, n: count() })
      .from(saasSubscriptions)
      .where(live)
      .groupBy(saasSubscriptions.plan, saasSubscriptions.status),
    db
      .select({ day: signupDay, n: count() })
      .from(saasAccounts)
      .where(gte(saasAccounts.createdAt, since))
      .groupBy(signupDay),
    // Daily active users: how many DIFFERENT people did something each day.
    db
      .select({ day: eventDay, n: countDistinct(saasEvents.userId) })
      .from(saasEvents)
      .where(gte(saasEvents.occurredAt, since))
      .groupBy(eventDay),
    db
      .select({ n: countDistinct(saasEvents.userId) })
      .from(saasEvents)
      .where(gte(saasEvents.occurredAt, new Date(now.getTime() - 7 * DAY_MS))),
    db.select({ accounts: count() }).from(saasAccounts),
  ]);

  const days = Array.from({ length: 30 }, (_, i) => addDays(firstDay, i));
  const plans = PLANS.map((plan) => {
    const rows = planRows.filter((r) => r.plan === plan);
    const pick = (s: SubStatus) => rows.find((r) => r.status === s)?.n ?? 0;
    return { plan, active: pick("active"), trialing: pick("trialing"), pastDue: pick("past_due") };
  });

  return {
    accounts,
    mrr: mrrRows as { currency: SaasCurrency; mrr: number; n: number }[],
    plans,
    signupsPerDay: days.map((day) => ({ day, n: signupRows.find((r) => r.day === day)?.n ?? 0 })),
    activePerDay: days.map((day) => ({ day, n: activeRows.find((r) => r.day === day)?.n ?? 0 })),
    weeklyActive: weekly.n,
    signups30: signupRows.reduce((n, r) => n + r.n, 0),
  };
}

// ── Accounts table ───────────────────────────────────────────────────

export const PAGE_SIZE = 10;

/**
 * Subqueries are built with a stand-alone query builder (no connection needed), so
 * importing this file never opens a database connection by itself.
 */
const qb = new QueryBuilder({ casing: "snake_case" });

/** Each account's live subscription, joined as a subquery. */
function liveSubs() {
  return qb
    .select({
      accountId: saasSubscriptions.accountId,
      plan: saasSubscriptions.plan,
      status: saasSubscriptions.status,
      mrr: saasSubscriptions.mrr,
      currency: saasSubscriptions.currency,
    })
    .from(saasSubscriptions)
    .where(live)
    .as("sub");
}

function seatCounts() {
  return qb
    .select({
      accountId: saasUsers.accountId,
      seats: count().as("seats"),
      lastActiveAt: sql<Date | null>`max(${saasUsers.lastActiveAt})`.as("last_active_at"),
    })
    .from(saasUsers)
    .groupBy(saasUsers.accountId)
    .as("seats");
}

const sub = liveSubs();
const seats = seatCounts();

const SORTS = {
  signed: saasAccounts.createdAt,
  name: saasAccounts.name,
  plan: sub.plan,
  status: sub.status,
  mrr: sub.mrr,
  seats: seats.seats,
  active: seats.lastActiveAt,
} as const;
export type AccountSortKey = keyof typeof SORTS;
export const ACCOUNT_SORT_KEYS = Object.keys(SORTS) as AccountSortKey[];

export async function getAccountTable({ q, sort, dir, page }: TableQuery<AccountSortKey>) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.saas);
  const db = getDb();
  const term = q.trim();
  const where: SQL | undefined = term
    ? or(
        ilike(saasAccounts.name, `%${term}%`),
        ilike(saasAccounts.country, `%${term}%`),
        ilike(sub.plan, `%${term}%`),
        ilike(sub.status, `%${term}%`),
      )
    : undefined;
  // "nulls last": accounts with no live plan or no activity sort after the rest.
  const column = SORTS[sort];
  const order = dir === "asc" ? sql`${column} asc nulls last` : sql`${column} desc nulls last`;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: saasAccounts.id,
        name: saasAccounts.name,
        country: saasAccounts.country,
        createdAt: saasAccounts.createdAt,
        plan: sub.plan,
        status: sub.status,
        mrr: sub.mrr,
        currency: sub.currency,
        seats: seats.seats,
        lastActiveAt: seats.lastActiveAt,
      })
      .from(saasAccounts)
      .leftJoin(sub, eq(sub.accountId, saasAccounts.id))
      .leftJoin(seats, eq(seats.accountId, saasAccounts.id))
      .where(where)
      .orderBy(order, desc(saasAccounts.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(saasAccounts)
      .leftJoin(sub, eq(sub.accountId, saasAccounts.id))
      .where(where),
  ]);
  return {
    rows: rows.map((r) => ({
      ...r,
      // Raw SQL aggregates come back as strings: make it a Date again.
      lastActiveAt: r.lastActiveAt ? new Date(r.lastActiveAt) : null,
    })),
    total,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

/** One account with its people and subscription history, for the edit dialog. */
export async function getAccountDetail(id: string) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.saas);
  const db = getDb();
  const [[account], users, subs] = await Promise.all([
    db.select().from(saasAccounts).where(eq(saasAccounts.id, id)).limit(1),
    db
      .select({
        id: saasUsers.id,
        name: saasUsers.name,
        email: saasUsers.email,
        role: saasUsers.role,
      })
      .from(saasUsers)
      .where(eq(saasUsers.accountId, id))
      .orderBy(asc(saasUsers.createdAt)),
    db
      .select({
        id: saasSubscriptions.id,
        plan: saasSubscriptions.plan,
        status: saasSubscriptions.status,
        mrr: saasSubscriptions.mrr,
        currency: saasSubscriptions.currency,
        startedAt: saasSubscriptions.startedAt,
        canceledAt: saasSubscriptions.canceledAt,
      })
      .from(saasSubscriptions)
      .where(eq(saasSubscriptions.accountId, id))
      .orderBy(desc(saasSubscriptions.startedAt)),
  ]);
  if (!account) return null;
  const current = subs.find((s) => s.status !== "canceled") ?? null;
  return { ...account, users, subscriptions: subs, current };
}
export type AccountDetail = NonNullable<Awaited<ReturnType<typeof getAccountDetail>>>;

export type PlanBreakdown = { plan: Plan; active: number; trialing: number; pastDue: number }[];
