import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DataTable, hrefWith, type DataColumn } from "@/components/demo/DataTable";
import { DemoHeader, DemoSection, HowItWorks, SqlBlock } from "@/components/demo/DemoChrome";
import { StatTile, StatTileSkeleton } from "@/components/demo/StatTile";
import { Container } from "@/components/layout/Container";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { PRESET_BY_ID } from "@/data/presets";
import { resetCrmDemo } from "@/lib/demo/crm/actions";
import { STAGE_LABELS, type Stage } from "@/lib/demo/crm/constants";
import {
  LEAD_SORT_KEYS,
  PAGE_SIZE,
  getBoard,
  getClients,
  getCrmStats,
  getLeadTable,
  type LeadSortKey,
} from "@/lib/demo/crm/queries";
import { formatMoney } from "@/lib/demo/money";
import { flatten, readTableQuery, uuidParam, type SearchParams } from "@/lib/demo/params";
import { formatDay } from "@/lib/demo/time";
import { CampaignChart } from "./CampaignChart";
import { LeadBoard } from "./LeadBoard";

export const metadata: Metadata = {
  title: "CRM demo",
  // Every ?sort=/?page=/?order= variant is the same page: search engines index only this URL.
  alternates: { canonical: "/demo/crm" },
  description:
    "A live agency CRM on a real Postgres database: a drag-and-drop lead pipeline, campaign results and a searchable lead list.",
};

const PATH = "/demo/crm";

const STAGE_BADGE: Record<Stage, BadgeColor> = {
  new: "white",
  contacted: "yellow",
  proposal: "purple",
  won: "teal",
  lost: "pink",
};

export default function CrmDemoPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Container className="flex flex-col gap-10">
      <DemoHeader title="Agency CRM" presetId="crm" reset={resetCrmDemo}>
        <p>
          Brightline, a small marketing agency with clients in India and abroad. Drag leads through
          the pipeline, add a new one, and see how the agency&apos;s campaigns are doing. Every move
          is saved to the database the moment you drop the card.
        </p>
      </DemoHeader>

      <DemoSection id="overview" title="At a glance">
        <Suspense fallback={<StatsFallback />}>
          <Stats />
        </Suspense>
      </DemoSection>

      <DemoSection id="pipeline" title="Pipeline">
        <Suspense fallback={<p className="text-muted">Loading the pipeline…</p>}>
          <Pipeline searchParams={searchParams} />
        </Suspense>
      </DemoSection>

      <DemoSection id="campaigns" title="Campaign performance, last 30 days">
        <Suspense fallback={<p className="text-muted">Loading campaigns…</p>}>
          <Campaigns />
        </Suspense>
      </DemoSection>

      <DemoSection id="leads" title="All leads">
        <Suspense fallback={<p className="text-muted">Loading leads…</p>}>
          <Leads searchParams={searchParams} />
        </Suspense>
      </DemoSection>

      <HowItWorks preset={PRESET_BY_ID.crm} schema="crm">
        <Card>
          <CardTitle level={3}>What happens when you drop a card</CardTitle>
          <p>
            The board moves the card straight away (an <em>optimistic update</em>), then calls a
            Server Action that saves it. If saving fails, React puts the card back by itself. The
            write is tiny:
          </p>
          <SqlBlock>{`UPDATE crm.leads
SET stage = 'proposal', stage_changed_at = now()
WHERE id = $1;

-- and the database only accepts real stages:
CHECK (stage IN ('new', 'contacted', 'proposal', 'won', 'lost'))`}</SqlBlock>
          <p className="mt-3">
            Campaign numbers have their own rule, because a funnel only narrows: a day can&apos;t
            have more clicks than impressions, or more conversions than clicks (
            <code>campaign_metrics_funnel_check</code>). One row per campaign per day is enforced
            with <code>UNIQUE (campaign_id, date)</code>, so a re-sent report can&apos;t count
            twice.
          </p>
        </Card>
      </HowItWorks>
    </Container>
  );
}

// ── Live sections ────────────────────────────────────────────────────

const STAT_LABELS = ["Open pipeline", "Win rate", "New leads, 30 days", "Conversions, 30 days"];

function StatsFallback() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {STAT_LABELS.map((l) => (
        <StatTileSkeleton key={l} label={l} />
      ))}
    </div>
  );
}

async function Stats() {
  const stats = await getCrmStats();
  const inr = stats.pipeline.find((p) => p.currency === "INR");
  const usd = stats.pipeline.find((p) => p.currency === "USD");
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <StatTile
        label={STAT_LABELS[0]}
        value={formatMoney(inr?.value ?? 0, "INR")}
        detail={`plus ${formatMoney(usd?.value ?? 0, "USD")}, across ${(inr?.n ?? 0) + (usd?.n ?? 0)} open leads`}
      />
      <StatTile
        label={STAT_LABELS[1]}
        value={`${Math.round(stats.winRate * 100)}%`}
        detail={`${stats.won} won, ${stats.lost} lost`}
        shadow="purple"
      />
      <StatTile
        label={STAT_LABELS[2]}
        value={stats.recentLeads}
        detail="Added to the pipeline"
        shadow="black"
      />
      <StatTile
        label={STAT_LABELS[3]}
        value={stats.conversions}
        detail={
          stats.costPerConversionInr
            ? `${formatMoney(Math.round(stats.costPerConversionInr), "INR")} per conversion on rupee campaigns`
            : "No campaign results yet"
        }
        shadow="pink"
      />
    </div>
  );
}

async function Pipeline({ searchParams }: { searchParams: SearchParams }) {
  const params = flatten(await searchParams);
  const focusId = uuidParam(params.lead);
  const [leads, clients] = await Promise.all([getBoard(), getClients()]);
  return (
    <LeadBoard
      key={focusId ?? "none"}
      leads={leads}
      clients={clients}
      focusId={focusId}
      closeHref={hrefWith(PATH, params, { lead: null }, "pipeline")}
    />
  );
}

async function Campaigns() {
  const { campaigns } = await getCrmStats();
  if (campaigns.length === 0) return <p className="text-muted">No campaign results yet.</p>;
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[2fr_3fr]">
      <Card as="section" aria-labelledby="conv-title">
        <CardTitle id="conv-title" level={3}>
          Conversions per campaign
        </CardTitle>
        <CampaignChart campaigns={campaigns} />
      </Card>
      <Card shadow="purple" className="relative overflow-x-auto">
        <table className="w-full min-w-150 text-left">
          <caption className="mb-2 card-title text-left">Campaign results</caption>
          <thead className="border-b-3 border-ink">
            <tr>
              <th scope="col" className="py-2 pr-3">
                Campaign
              </th>
              <th scope="col" className="py-2 pr-3 text-right">
                Impressions
              </th>
              <th scope="col" className="py-2 pr-3 text-right">
                Clicks
              </th>
              <th scope="col" className="py-2 pr-3 text-right">
                CTR
              </th>
              <th scope="col" className="py-2 pr-3 text-right">
                Conversions
              </th>
              <th scope="col" className="py-2 text-right">
                Spend
              </th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => (
              <tr key={c.id} className="border-t-2 border-ink/15 tabular-nums">
                <th scope="row" className="py-2 pr-3 text-left font-bold">
                  {c.name} <span className="font-normal text-muted">({c.channel})</span>
                </th>
                <td className="py-2 pr-3 text-right">{c.impressions.toLocaleString("en-IN")}</td>
                <td className="py-2 pr-3 text-right">{c.clicks.toLocaleString("en-IN")}</td>
                <td className="py-2 pr-3 text-right">
                  {c.impressions ? ((c.clicks / c.impressions) * 100).toFixed(1) : "0.0"}%
                </td>
                <td className="py-2 pr-3 text-right">{c.conversions}</td>
                <td className="py-2 text-right">{formatMoney(c.spend, c.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-muted">
          CTR = clicks ÷ impressions. Spend is in each client&apos;s currency.
        </p>
      </Card>
    </div>
  );
}

const COLUMNS: DataColumn<LeadSortKey>[] = [
  { key: "title", label: "Lead" },
  { key: "client", label: "Client" },
  { key: "stage", label: "Stage" },
  { key: "value", label: "Value", numeric: true },
  { key: "owner", label: "Owner" },
  { key: "created", label: "Added" },
  { key: "-actions", label: "" },
];

async function Leads({ searchParams }: { searchParams: SearchParams }) {
  const params = flatten(await searchParams);
  const query = readTableQuery(params, LEAD_SORT_KEYS, "created");
  const { rows, total, pages } = await getLeadTable(query);
  return (
    <DataTable
      path={PATH}
      anchor="leads"
      params={params}
      query={query}
      total={total}
      pages={pages}
      pageSize={PAGE_SIZE}
      columns={COLUMNS}
      noun="leads"
      searchPlaceholder="Title, client, owner or stage"
      caption="All leads."
      rows={rows.map((l) => ({
        id: l.id,
        cells: [
          <span key="title" className="font-bold">
            {l.title}
          </span>,
          l.clientName ?? <span className="text-muted">Prospect</span>,
          <Badge key="stage" color={STAGE_BADGE[l.stage]}>
            {STAGE_LABELS[l.stage]}
          </Badge>,
          formatMoney(l.value, l.currency),
          l.owner ?? "–",
          <span key="created" className="whitespace-nowrap">
            {formatDay(l.createdAt)}
          </span>,
          <Link
            key="edit"
            href={hrefWith(PATH, params, { lead: l.id }, "pipeline")}
            scroll={false}
            rel="nofollow"
            className="font-bold text-accent underline underline-offset-4"
          >
            Edit<span className="sr-only"> {l.title}</span>
          </Link>,
        ],
      }))}
    />
  );
}
