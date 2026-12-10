/**
 * Fake but realistic data for the CRM demo: "Brightline", a marketing agency.
 * Clients in India and abroad, a pipeline of leads at every stage, and campaigns
 * with a daily row of results for the last 30 days.
 */
import { fakerEN_GB, fakerEN_IN, fakerEN_US } from "@faker-js/faker";
import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { crmCampaignMetrics, crmCampaigns, crmClients, crmLeads } from "@/db/schema";
import { OWNERS, type Channel, type CrmCurrency, type Stage } from "@/lib/demo/crm/constants";
import { addDays, dayKey } from "@/lib/demo/time";

const DAY_MS = 24 * 60 * 60_000;

const INDUSTRIES = [
  "Retail",
  "Healthcare",
  "Education",
  "Hospitality",
  "Fintech",
  "Real estate",
  "Food & beverage",
  "SaaS",
];

const LEAD_WORK = [
  "Website revamp",
  "Festive season campaign",
  "SEO retainer",
  "Brand refresh",
  "Social media management",
  "Product launch",
  "Performance marketing",
  "Email newsletter setup",
  "Video ad series",
  "Influencer programme",
];

/** How likely a click is per impression, and a conversion per click, by channel. */
const CHANNEL_RATES: Record<Channel, { ctr: [number, number]; cvr: [number, number] }> = {
  email: { ctr: [0.03, 0.06], cvr: [0.04, 0.09] },
  social: { ctr: [0.008, 0.02], cvr: [0.01, 0.03] },
  search: { ctr: [0.03, 0.07], cvr: [0.03, 0.07] },
  display: { ctr: [0.002, 0.006], cvr: [0.005, 0.02] },
};

type Client = typeof crmClients.$inferInsert & { id: string; name: string; international: boolean };

export function buildCrmSeed(now = new Date()) {
  const today = dayKey(now);
  const seed = Number(today.replaceAll("-", "")) + 3;
  for (const f of [fakerEN_IN, fakerEN_US, fakerEN_GB]) f.seed(seed);
  const rand = fakerEN_IN;

  const clients: Client[] = [
    ...Array.from({ length: 11 }, () => ({ f: fakerEN_IN, international: false })),
    ...Array.from({ length: 3 }, () => ({ f: fakerEN_US, international: true })),
    ...Array.from({ length: 2 }, () => ({ f: fakerEN_GB, international: true })),
  ].map(({ f, international }) => ({
    id: crypto.randomUUID(),
    name: f.company.name().slice(0, 80),
    industry: rand.helpers.arrayElement(INDUSTRIES),
    createdAt: new Date(now.getTime() - rand.number.int({ min: 60, max: 400 }) * DAY_MS),
    international,
  }));
  const currencyOf = (c: Client | undefined): CrmCurrency => (c?.international ? "USD" : "INR");

  // Leads: many early-stage, fewer at the end of the funnel (as in real life).
  const leads: (typeof crmLeads.$inferInsert)[] = [];
  const stageWeights: { weight: number; value: Stage }[] = [
    { weight: 30, value: "new" },
    { weight: 25, value: "contacted" },
    { weight: 18, value: "proposal" },
    { weight: 15, value: "won" },
    { weight: 12, value: "lost" },
  ];
  for (let i = 0; i < 48; i++) {
    // About a third are prospects that aren't clients yet.
    const client =
      rand.number.int({ min: 1, max: 3 }) === 1 ? undefined : rand.helpers.arrayElement(clients);
    const company = client?.name ?? fakerEN_IN.company.name();
    const currency = currencyOf(client);
    const createdAt = new Date(now.getTime() - rand.number.int({ min: 1, max: 60 }) * DAY_MS);
    const stage = rand.helpers.weightedArrayElement(stageWeights);
    leads.push({
      clientId: client?.id ?? null,
      title: `${rand.helpers.arrayElement(LEAD_WORK)}: ${company}`.slice(0, 100),
      stage,
      // INR deals ₹50k to ₹15L; USD deals $1k to $25k (in paise/cents).
      value:
        currency === "INR"
          ? rand.number.int({ min: 5, max: 150 }) * 10_000 * 100
          : rand.number.int({ min: 10, max: 250 }) * 100 * 100,
      currency,
      owner: rand.helpers.arrayElement(OWNERS),
      createdAt,
      stageChangedAt: new Date(
        createdAt.getTime() +
          rand.number.float({ min: 0, max: 1 }) * (now.getTime() - createdAt.getTime()),
      ),
    });
  }

  // Campaigns: each runs for a few weeks; some are still running.
  const campaigns: (typeof crmCampaigns.$inferInsert & {
    id: string;
    channel: Channel;
    startsOn: string;
    endsOn: string | null;
  })[] = [];
  const metrics: (typeof crmCampaignMetrics.$inferInsert)[] = [];
  const channels: Channel[] = [
    "search",
    "social",
    "email",
    "display",
    "search",
    "social",
    "email",
    "search",
  ];
  channels.forEach((channel, i) => {
    const client = clients[i % clients.length];
    const startsOn = addDays(today, -rand.number.int({ min: 10, max: 45 }));
    const running = i % 3 !== 0;
    const endsOn = running
      ? addDays(today, rand.number.int({ min: 5, max: 30 }))
      : addDays(startsOn, rand.number.int({ min: 7, max: 9 }));
    const currency = currencyOf(client);
    const id = crypto.randomUUID();
    campaigns.push({
      id,
      clientId: client.id,
      name: `${client.name.split(/[ ,]/)[0]} ${channel} ${["push", "boost", "sprint", "launch"][i % 4]}`,
      channel,
      budget:
        (currency === "INR"
          ? rand.number.int({ min: 50, max: 400 }) * 1_000
          : rand.number.int({ min: 2, max: 12 }) * 1_000) * 100,
      currency,
      startsOn,
      endsOn,
    });

    const rates = CHANNEL_RATES[channel];
    for (let d = -29; d <= 0; d++) {
      const day = addDays(today, d);
      if (day < startsOn || (endsOn && day > endsOn)) continue;
      const impressions = rand.number.int({ min: 2_000, max: 25_000 });
      const clicks = Math.round(
        impressions * rand.number.float({ min: rates.ctr[0], max: rates.ctr[1] }),
      );
      const conversions = Math.round(
        clicks * rand.number.float({ min: rates.cvr[0], max: rates.cvr[1] }),
      );
      // Cost per click: ₹4–₹18, or $0.20–$1.20.
      const cpc =
        currency === "INR"
          ? rand.number.int({ min: 400, max: 1_800 })
          : rand.number.int({ min: 20, max: 120 });
      metrics.push({
        campaignId: id,
        date: day,
        impressions,
        clicks,
        conversions,
        spend: clicks * cpc,
      });
    }
  });

  return {
    clients: clients.map((c) => ({
      id: c.id,
      name: c.name,
      industry: c.industry,
      createdAt: c.createdAt,
    })),
    leads,
    campaigns,
    metrics,
  };
}

/** Wipe the crm schema and fill it again, as ONE transaction. */
export async function seedCrm(db: Db, now = new Date()) {
  const data = buildCrmSeed(now);
  await db.batch([
    db.execute(sql`truncate table crm.campaign_metrics, crm.campaigns, crm.leads, crm.clients`),
    db.insert(crmClients).values(data.clients),
    db.insert(crmLeads).values(data.leads),
    db.insert(crmCampaigns).values(data.campaigns),
    db.insert(crmCampaignMetrics).values(data.metrics),
  ]);
  return {
    clients: data.clients.length,
    leads: data.leads.length,
    campaigns: data.campaigns.length,
    campaign_metrics: data.metrics.length,
  };
}
