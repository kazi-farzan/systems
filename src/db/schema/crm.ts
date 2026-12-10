/**
 * The CRM demo's tables, in their own Postgres schema "crm".
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  integer,
  pgSchema,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Relative path (not "@/..."): drizzle-kit loads this file outside Next.js.
import {
  CRM_LIMITS,
  type Channel,
  type CrmCurrency,
  type Stage,
} from "../../lib/demo/crm/constants";

export const crmSchema = pgSchema("crm");

export const crmClients = crmSchema.table("clients", {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: CRM_LIMITS.name }).notNull(),
  industry: varchar({ length: CRM_LIMITS.industry }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const crmLeads = crmSchema.table(
  "leads",
  {
    id: uuid().primaryKey().defaultRandom(),
    // Optional: a lead can be a company that isn't a client yet.
    clientId: uuid().references(() => crmClients.id, { onDelete: "set null" }),
    title: varchar({ length: CRM_LIMITS.title }).notNull(),
    stage: varchar({ length: 10 }).$type<Stage>().notNull().default("new"),
    /** Expected deal size, in paise/cents. */
    value: bigint({ mode: "number" }).notNull().default(0),
    currency: varchar({ length: 3 }).$type<CrmCurrency>().notNull().default("INR"),
    owner: varchar({ length: CRM_LIMITS.owner }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** When it last moved column: the board sorts each column by this. */
    stageChangedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("leads_stage_check", sql`${t.stage} in ('new', 'contacted', 'proposal', 'won', 'lost')`),
    check("leads_value_check", sql`${t.value} >= 0`),
    check("leads_currency_check", sql`${t.currency} in ('INR', 'USD')`),
    index("leads_stage_idx").on(t.stage, t.stageChangedAt),
    index("leads_client_id_idx").on(t.clientId),
  ],
);

export const crmCampaigns = crmSchema.table(
  "campaigns",
  {
    id: uuid().primaryKey().defaultRandom(),
    clientId: uuid()
      .notNull()
      .references(() => crmClients.id, { onDelete: "cascade" }),
    name: varchar({ length: CRM_LIMITS.name }).notNull(),
    channel: varchar({ length: 10 }).$type<Channel>().notNull(),
    budget: bigint({ mode: "number" }).notNull().default(0),
    currency: varchar({ length: 3 }).$type<CrmCurrency>().notNull().default("INR"),
    startsOn: date().notNull(),
    endsOn: date(),
  },
  (t) => [
    check("campaigns_channel_check", sql`${t.channel} in ('email', 'social', 'search', 'display')`),
    check("campaigns_budget_check", sql`${t.budget} >= 0`),
    check("campaigns_currency_check", sql`${t.currency} in ('INR', 'USD')`),
    check("campaigns_dates_check", sql`${t.endsOn} is null or ${t.endsOn} >= ${t.startsOn}`),
    index("campaigns_client_id_idx").on(t.clientId),
  ],
);

/** One row per campaign per day: the numbers the ad platforms report back. */
export const crmCampaignMetrics = crmSchema.table(
  "campaign_metrics",
  {
    id: uuid().primaryKey().defaultRandom(),
    campaignId: uuid()
      .notNull()
      .references(() => crmCampaigns.id, { onDelete: "cascade" }),
    date: date().notNull(),
    impressions: integer().notNull().default(0),
    clicks: integer().notNull().default(0),
    conversions: integer().notNull().default(0),
    /** In the campaign's currency, paise/cents. */
    spend: bigint({ mode: "number" }).notNull().default(0),
  },
  (t) => [
    unique("campaign_metrics_campaign_date_unique").on(t.campaignId, t.date),
    // A funnel only narrows: you can't click more than you saw, or convert more than you clicked.
    check(
      "campaign_metrics_funnel_check",
      sql`${t.impressions} >= ${t.clicks} and ${t.clicks} >= ${t.conversions} and ${t.conversions} >= 0`,
    ),
    check("campaign_metrics_spend_check", sql`${t.spend} >= 0`),
  ],
);
