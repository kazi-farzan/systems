/**
 * Fake but realistic data for the SaaS demo: "Tasklane", a team task tracker.
 * Accounts sign up over the last 90 days (faster lately), users log activity events,
 * and subscriptions carry the money. Some accounts upgraded from Free, so they have an
 * old, canceled subscription kept as history.
 */
import { fakerEN_GB, fakerEN_IN, fakerEN_US, type Faker } from "@faker-js/faker";
import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { saasAccounts, saasEvents, saasSubscriptions, saasUsers } from "@/db/schema";
import {
  PLAN_PRICES,
  currencyFor,
  type Plan,
  type Role,
  type SubStatus,
} from "@/lib/demo/saas/constants";
import { dayKey } from "@/lib/demo/time";

const DAY_MS = 24 * 60 * 60_000;

const EVENT_NAMES = [
  "task.created",
  "task.completed",
  "comment.added",
  "project.viewed",
  "board.updated",
];

type Account = typeof saasAccounts.$inferInsert & { id: string; createdAt: Date };
type User = typeof saasUsers.$inferInsert & { id: string; createdAt: Date };
type Subscription = typeof saasSubscriptions.$inferInsert;
type Event = typeof saasEvents.$inferInsert;

function fakerFor(country: string): Faker {
  if (country === "IN") return fakerEN_IN;
  if (country === "GB") return fakerEN_GB;
  return fakerEN_US;
}

export function buildSaasSeed(now = new Date()) {
  const seed = Number(dayKey(now).replaceAll("-", "")) + 2;
  for (const f of [fakerEN_IN, fakerEN_US, fakerEN_GB]) f.seed(seed);
  const rand = fakerEN_IN;

  const accounts: Account[] = [];
  const users: User[] = [];
  const subscriptions: Subscription[] = [];
  const events: Event[] = [];
  let n = 0;

  for (let i = 0; i < 105; i++) {
    // Squaring a 0..1 random number bunches values near 0: more recent signups.
    const daysAgo = Math.floor(rand.number.float({ min: 0, max: 1 }) ** 1.6 * 90);
    const createdAt = new Date(
      now.getTime() - daysAgo * DAY_MS - rand.number.int({ min: 0, max: 23 * 60 }) * 60_000,
    );
    if (createdAt > now) continue;
    const country = rand.helpers.weightedArrayElement([
      { weight: 60, value: "IN" },
      { weight: 15, value: "US" },
      { weight: 10, value: "GB" },
      { weight: 8, value: "DE" },
      { weight: 7, value: "SG" },
    ]);
    const f = fakerFor(country);
    const account: Account = {
      id: crypto.randomUUID(),
      name: f.company.name().slice(0, 80),
      country,
      createdAt,
    };
    accounts.push(account);

    // People: one owner plus a few teammates who joined a little later.
    const size = rand.number.int({ min: 1, max: 5 });
    const members: User[] = [];
    for (let u = 0; u < size; u++) {
      const first = f.person.firstName();
      const last = f.person.lastName();
      const role: Role = u === 0 ? "owner" : u === 1 && size > 3 ? "admin" : "member";
      members.push({
        id: crypto.randomUUID(),
        accountId: account.id,
        name: `${first} ${last}`,
        email: `${first}.${last}.${n++}@example.com`.toLowerCase().replace(/[^a-z0-9.@]/g, ""),
        role,
        createdAt: new Date(
          Math.min(
            now.getTime(),
            createdAt.getTime() + u * rand.number.int({ min: 0, max: 3 }) * DAY_MS,
          ),
        ),
      });
    }

    // Money: free, pro or team. Churned accounts only have a canceled subscription.
    const currency = currencyFor(country);
    const plan = rand.helpers.weightedArrayElement<Plan>([
      { weight: 50, value: "free" },
      { weight: 35, value: "pro" },
      { weight: 15, value: "team" },
    ]);
    const churned = rand.number.int({ min: 1, max: 100 }) <= 8 && daysAgo > 20;
    let startedAt = createdAt;
    if (plan !== "free" && daysAgo > 20 && rand.number.int({ min: 1, max: 100 }) <= 30) {
      // Upgraded from Free some days after signing up.
      startedAt = new Date(createdAt.getTime() + rand.number.int({ min: 3, max: 15 }) * DAY_MS);
      subscriptions.push({
        accountId: account.id,
        plan: "free",
        status: "canceled",
        mrr: 0,
        currency,
        startedAt: createdAt,
        canceledAt: startedAt,
      });
    }
    let status: SubStatus = "active";
    if (churned) status = "canceled";
    else if (plan !== "free" && daysAgo < 14) status = "trialing";
    else if (plan !== "free" && rand.number.int({ min: 1, max: 100 }) <= 6) status = "past_due";
    subscriptions.push({
      accountId: account.id,
      plan,
      status,
      mrr: PLAN_PRICES[plan][currency],
      currency,
      startedAt,
      canceledAt: churned
        ? new Date(
            Math.max(
              startedAt.getTime() + DAY_MS,
              now.getTime() - rand.number.int({ min: 15, max: 20 }) * DAY_MS,
            ),
          )
        : null,
    });

    // Activity: each person has a habit (how often they show up). One event per active day.
    const lastDay = churned ? 15 : 0;
    for (const user of members) {
      const habit = rand.number.float({ min: 0.1, max: 0.8 });
      let lastActive: Date | null = null;
      for (let d = 29; d >= lastDay; d--) {
        const at = new Date(
          now.getTime() - d * DAY_MS - rand.number.int({ min: 0, max: 10 * 60 }) * 60_000,
        );
        if (at < user.createdAt || at > now) continue;
        if (rand.number.float({ min: 0, max: 1 }) > habit) continue;
        events.push({
          accountId: account.id,
          userId: user.id,
          name: rand.helpers.arrayElement(EVENT_NAMES),
          occurredAt: at,
        });
        lastActive = at;
      }
      user.lastActiveAt = lastActive;
    }
    users.push(...members);
  }

  return { accounts, users, subscriptions, events };
}

/** Wipe the saas schema and fill it again, as ONE transaction. */
export async function seedSaas(db: Db, now = new Date()) {
  const data = buildSaasSeed(now);
  // Big inserts are split: Postgres allows at most 65,535 values per statement.
  const eventChunks: Event[][] = [];
  for (let i = 0; i < data.events.length; i += 2_000) {
    eventChunks.push(data.events.slice(i, i + 2_000));
  }
  await db.batch([
    db.execute(sql`truncate table saas.events, saas.subscriptions, saas.users, saas.accounts`),
    db.insert(saasAccounts).values(data.accounts),
    db.insert(saasUsers).values(data.users),
    db.insert(saasSubscriptions).values(data.subscriptions),
    ...eventChunks.map((chunk) => db.insert(saasEvents).values(chunk)),
  ]);
  return {
    accounts: data.accounts.length,
    users: data.users.length,
    subscriptions: data.subscriptions.length,
    events: data.events.length,
  };
}
