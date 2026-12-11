/**
 * Everything the CRM dashboard READS. Server only.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import { asc, count, desc, eq, gte, ilike, inArray, or, sql, sum, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { crmCampaignMetrics, crmCampaigns, crmClients, crmLeads } from "@/db/schema";
import type { TableQuery } from "@/lib/demo/params";
import { addDays, dayKey } from "@/lib/demo/time";
import type { CrmCurrency, Stage } from "./constants";

const DAY_MS = 24 * 60 * 60_000;
const OPEN: Stage[] = ["new", "contacted", "proposal"];

export async function getCrmStats() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.crm);
  const now = new Date(); // inside the cache: "now" is when this entry was filled
  const db = getDb();
  const since = addDays(dayKey(now), -29);

  const [pipelineRows, outcomeRows, [{ recent }], campaignRows] = await Promise.all([
    db
      .select({
        currency: crmLeads.currency,
        value: sum(crmLeads.value).mapWith(Number),
        n: count(),
      })
      .from(crmLeads)
      .where(inArray(crmLeads.stage, OPEN))
      .groupBy(crmLeads.currency),
    db
      .select({ stage: crmLeads.stage, n: count() })
      .from(crmLeads)
      .where(inArray(crmLeads.stage, ["won", "lost"]))
      .groupBy(crmLeads.stage),
    db
      .select({ recent: count() })
      .from(crmLeads)
      .where(gte(crmLeads.createdAt, new Date(now.getTime() - 30 * DAY_MS))),
    // Campaign results over the last 30 days, one row per campaign.
    db
      .select({
        id: crmCampaigns.id,
        name: crmCampaigns.name,
        channel: crmCampaigns.channel,
        currency: crmCampaigns.currency,
        impressions: sum(crmCampaignMetrics.impressions).mapWith(Number),
        clicks: sum(crmCampaignMetrics.clicks).mapWith(Number),
        conversions: sum(crmCampaignMetrics.conversions).mapWith(Number),
        spend: sum(crmCampaignMetrics.spend).mapWith(Number),
      })
      .from(crmCampaigns)
      .innerJoin(crmCampaignMetrics, eq(crmCampaignMetrics.campaignId, crmCampaigns.id))
      .where(gte(crmCampaignMetrics.date, since))
      .groupBy(crmCampaigns.id)
      .orderBy(desc(sum(crmCampaignMetrics.conversions))),
  ]);

  const won = outcomeRows.find((r) => r.stage === "won")?.n ?? 0;
  const lost = outcomeRows.find((r) => r.stage === "lost")?.n ?? 0;
  const spendInr = campaignRows.filter((c) => c.currency === "INR");

  return {
    pipeline: pipelineRows as { currency: CrmCurrency; value: number; n: number }[],
    winRate: won + lost ? won / (won + lost) : 0,
    won,
    lost,
    recentLeads: recent,
    campaigns: campaignRows as (Omit<(typeof campaignRows)[number], "currency"> & {
      currency: CrmCurrency;
    })[],
    conversions: campaignRows.reduce((n, c) => n + c.conversions, 0),
    // Cost per conversion, rupee campaigns only (never mix currencies).
    costPerConversionInr:
      spendInr.reduce((n, c) => n + c.conversions, 0) > 0
        ? spendInr.reduce((n, c) => n + c.spend, 0) /
          spendInr.reduce((n, c) => n + c.conversions, 0)
        : 0,
  };
}

const leadFields = {
  id: crmLeads.id,
  title: crmLeads.title,
  stage: crmLeads.stage,
  value: crmLeads.value,
  currency: crmLeads.currency,
  owner: crmLeads.owner,
  clientId: crmLeads.clientId,
  clientName: crmClients.name,
  createdAt: crmLeads.createdAt,
  stageChangedAt: crmLeads.stageChangedAt,
};

/** Every lead for the board (the table cap keeps this at 500 at most). */
export async function getBoard() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.crm);
  return getDb()
    .select(leadFields)
    .from(crmLeads)
    .leftJoin(crmClients, eq(crmLeads.clientId, crmClients.id))
    .orderBy(desc(crmLeads.stageChangedAt));
}
export type BoardLead = Awaited<ReturnType<typeof getBoard>>[number];

export async function getClients() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.crm);
  return getDb()
    .select({ id: crmClients.id, name: crmClients.name })
    .from(crmClients)
    .orderBy(asc(crmClients.name));
}
export type CrmClient = Awaited<ReturnType<typeof getClients>>[number];

// ── Leads table ──────────────────────────────────────────────────────

export const PAGE_SIZE = 10;

const SORTS = {
  title: crmLeads.title,
  client: crmClients.name,
  stage: crmLeads.stage,
  value: crmLeads.value,
  owner: crmLeads.owner,
  created: crmLeads.createdAt,
} as const;
export type LeadSortKey = keyof typeof SORTS;
export const LEAD_SORT_KEYS = Object.keys(SORTS) as LeadSortKey[];

export async function getLeadTable({ q, sort, dir, page }: TableQuery<LeadSortKey>) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.crm);
  const db = getDb();
  const term = q.trim();
  const where: SQL | undefined = term
    ? or(
        ilike(crmLeads.title, `%${term}%`),
        ilike(crmClients.name, `%${term}%`),
        ilike(crmLeads.owner, `%${term}%`),
        ilike(crmLeads.stage, `%${term}%`),
      )
    : undefined;
  const column = SORTS[sort];
  const order = dir === "asc" ? sql`${column} asc nulls last` : sql`${column} desc nulls last`;

  const [rows, [{ total }]] = await Promise.all([
    db
      .select(leadFields)
      .from(crmLeads)
      .leftJoin(crmClients, eq(crmLeads.clientId, crmClients.id))
      .where(where)
      .orderBy(order, desc(crmLeads.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(crmLeads)
      .leftJoin(crmClients, eq(crmLeads.clientId, crmClients.id))
      .where(where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
