/**
 * The SaaS demo's tables, in their own Postgres schema "saas".
 *
 * Signups and daily active users are counted live from accounts and events. At real
 * scale you'd roll them up into a daily_metrics table once a night instead.
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  pgSchema,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Relative path (not "@/..."): drizzle-kit loads this file outside Next.js.
import {
  SAAS_LIMITS,
  type Plan,
  type Role,
  type SaasCurrency,
  type SubStatus,
} from "../../lib/demo/saas/constants";

export const saasSchema = pgSchema("saas");

export const saasAccounts = saasSchema.table(
  "accounts",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: varchar({ length: SAAS_LIMITS.name }).notNull(),
    /** ISO country code: decides the billing currency. */
    country: varchar({ length: 2 }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("accounts_created_at_idx").on(t.createdAt)],
);

export const saasUsers = saasSchema.table(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    accountId: uuid()
      .notNull()
      .references(() => saasAccounts.id, { onDelete: "cascade" }),
    name: varchar({ length: SAAS_LIMITS.name }).notNull(),
    email: varchar({ length: SAAS_LIMITS.email }).notNull().unique(),
    role: varchar({ length: 10 }).$type<Role>().notNull().default("member"),
    lastActiveAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("users_role_check", sql`${t.role} in ('owner', 'admin', 'member')`),
    index("users_account_id_idx").on(t.accountId),
  ],
);

export const saasSubscriptions = saasSchema.table(
  "subscriptions",
  {
    id: uuid().primaryKey().defaultRandom(),
    accountId: uuid()
      .notNull()
      .references(() => saasAccounts.id, { onDelete: "cascade" }),
    plan: varchar({ length: 10 }).$type<Plan>().notNull(),
    status: varchar({ length: 10 }).$type<SubStatus>().notNull().default("active"),
    /** Monthly recurring revenue from this subscription, in paise/cents. */
    mrr: bigint({ mode: "number" }).notNull().default(0),
    currency: varchar({ length: 3 }).$type<SaasCurrency>().notNull(),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    canceledAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    check("subscriptions_plan_check", sql`${t.plan} in ('free', 'pro', 'team')`),
    check(
      "subscriptions_status_check",
      sql`${t.status} in ('trialing', 'active', 'past_due', 'canceled')`,
    ),
    check("subscriptions_mrr_check", sql`${t.mrr} >= 0`),
    check("subscriptions_currency_check", sql`${t.currency} in ('INR', 'USD')`),
    check(
      "subscriptions_canceled_at_check",
      sql`(${t.status} = 'canceled') = (${t.canceledAt} is not null)`,
    ),
    // At most ONE live subscription per account. Old, canceled ones are kept as
    // history, so this is a "partial" unique index: it only looks at live rows.
    uniqueIndex("subscriptions_one_live_per_account")
      .on(t.accountId)
      .where(sql`status <> 'canceled'`),
  ],
);

export const saasEvents = saasSchema.table(
  "events",
  {
    id: uuid().primaryKey().defaultRandom(),
    accountId: uuid()
      .notNull()
      .references(() => saasAccounts.id, { onDelete: "cascade" }),
    userId: uuid().references(() => saasUsers.id, { onDelete: "cascade" }),
    /** What happened, e.g. "task.created". */
    name: varchar({ length: 40 }).notNull(),
    occurredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("events_occurred_at_idx").on(t.occurredAt),
    index("events_account_id_idx").on(t.accountId),
    index("events_user_id_idx").on(t.userId),
  ],
);
