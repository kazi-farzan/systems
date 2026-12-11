import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DataTable, hrefWith, type DataColumn } from "@/components/demo/DataTable";
import { DemoHeader, DemoSection, HowItWorks, SqlBlock } from "@/components/demo/DemoChrome";
import { StatTile, StatTileSkeleton } from "@/components/demo/StatTile";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { PRESET_BY_ID } from "@/data/presets";
import { formatMoney } from "@/lib/demo/money";
import { flatten, readTableQuery, uuidParam, type SearchParams } from "@/lib/demo/params";
import { resetSaasDemo } from "@/lib/demo/saas/actions";
import { PLAN_PRICES } from "@/lib/demo/saas/constants";
import {
  ACCOUNT_SORT_KEYS,
  PAGE_SIZE,
  getAccountDetail,
  getAccountTable,
  getSaasStats,
  type AccountSortKey,
  type PlanBreakdown,
} from "@/lib/demo/saas/queries";
import { atStudioTime, formatDay } from "@/lib/demo/time";
import { AccountDialogs, SUB_BADGE } from "./AccountDialogs";
import { SaasCharts } from "./SaasCharts";

export const metadata: Metadata = {
  title: "SaaS demo",
  // Every ?sort=/?page=/?order= variant is the same page: search engines index only this URL.
  alternates: { canonical: "/demo/saas" },
  description:
    "A live SaaS metrics dashboard on a real Postgres database: signups, daily active users, MRR from subscriptions and a plan breakdown.",
};

const PATH = "/demo/saas";

export default function SaasDemoPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Container className="flex flex-col gap-10">
      <DemoHeader title="SaaS metrics" presetId="saas" reset={resetSaasDemo}>
        <p>
          Tasklane, a team task tracker sold monthly in rupees and dollars. Every number is counted
          live from accounts, subscriptions and activity events. Sign up a new account, upgrade it,
          let its card fail, and watch MRR move.
        </p>
      </DemoHeader>

      <DemoSection id="overview" title="Right now">
        <Suspense fallback={<StatsFallback />}>
          <Stats />
        </Suspense>
      </DemoSection>

      <DemoSection id="accounts" title="Accounts">
        <Suspense fallback={<p className="text-muted">Loading accounts…</p>}>
          <Accounts searchParams={searchParams} />
        </Suspense>
      </DemoSection>

      <HowItWorks preset={PRESET_BY_ID.saas} schema="saas">
        <Card>
          <CardTitle level={3}>Where MRR comes from</CardTitle>
          <p>
            MRR (monthly recurring revenue) is the sum of what every paying subscription brings in
            each month. Trials don&apos;t count yet; a failed card (past due) still does, until
            it&apos;s canceled:
          </p>
          <SqlBlock>{`SELECT currency, sum(mrr)
FROM saas.subscriptions
WHERE status IN ('active', 'past_due')
GROUP BY currency;

-- one live subscription per account, enforced:
CREATE UNIQUE INDEX subscriptions_one_live_per_account
  ON saas.subscriptions (account_id)
  WHERE status <> 'canceled';`}</SqlBlock>
          <p className="mt-3">
            A plan change ends the old row and adds a new one, so last month&apos;s revenue is never
            rewritten. The <strong>partial</strong> unique index only looks at live rows: history
            can pile up, but two live plans at once is impossible. Rupees and dollars are never
            added together.
          </p>
        </Card>
      </HowItWorks>
    </Container>
  );
}

// ── Live sections ────────────────────────────────────────────────────

const STAT_LABELS = ["MRR", "Accounts", "Signups, 30 days", "Weekly active users"];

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
  const stats = await getSaasStats();
  const inr = stats.mrr.find((r) => r.currency === "INR");
  const usd = stats.mrr.find((r) => r.currency === "USD");
  const shortDay = (day: string) => formatDay(atStudioTime(day, 720)).replace(/^\w+, /, "");

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={STAT_LABELS[0]}
          value={formatMoney(inr?.mrr ?? 0, "INR")}
          detail={`plus ${formatMoney(usd?.mrr ?? 0, "USD")} from abroad, ${(inr?.n ?? 0) + (usd?.n ?? 0)} paying subscriptions`}
        />
        <StatTile
          label={STAT_LABELS[1]}
          value={stats.accounts}
          detail="Including free and canceled"
          shadow="purple"
        />
        <StatTile
          label={STAT_LABELS[2]}
          value={stats.signups30}
          detail="New accounts in the last 30 days"
          shadow="black"
        />
        <StatTile
          label={STAT_LABELS[3]}
          value={stats.weeklyActive}
          detail="Different people active in the last 7 days"
          shadow="pink"
        />
      </div>
      <SaasCharts
        signups={stats.signupsPerDay.map((d) => ({ label: shortDay(d.day), n: d.n }))}
        active={stats.activePerDay.map((d) => ({ label: shortDay(d.day), n: d.n }))}
      />
      <PlanBreakdownCard plans={stats.plans} />
    </div>
  );
}

/** Live subscriptions per plan, as plain HTML bars (no chart library needed). */
function PlanBreakdownCard({ plans }: { plans: PlanBreakdown }) {
  const totals = plans.map((p) => p.active + p.trialing + p.pastDue);
  const max = Math.max(1, ...totals);
  return (
    <Card shadow="black" as="section" aria-labelledby="plans-title">
      <CardTitle id="plans-title">Plan breakdown</CardTitle>
      <ul className="flex flex-col gap-4">
        {plans.map((p, i) => (
          <li key={p.plan} className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-extrabold capitalize">
                {p.plan}{" "}
                <span className="font-normal text-muted">
                  {formatMoney(PLAN_PRICES[p.plan].INR, "INR")} or{" "}
                  {formatMoney(PLAN_PRICES[p.plan].USD, "USD")} a month
                </span>
              </span>
              <span className="tabular-nums">
                <strong>{totals[i]}</strong> accounts: {p.active} active, {p.trialing} trialing,{" "}
                {p.pastDue} past due
              </span>
            </div>
            <div className="h-4 border-2 border-ink bg-paper" aria-hidden="true">
              <div className="h-full bg-accent" style={{ width: `${(totals[i] / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const COLUMNS: DataColumn<AccountSortKey>[] = [
  { key: "name", label: "Account" },
  { key: "plan", label: "Plan" },
  { key: "status", label: "Status" },
  { key: "mrr", label: "MRR", numeric: true },
  { key: "seats", label: "Users", numeric: true },
  { key: "active", label: "Last active" },
  { key: "signed", label: "Signed up" },
  { key: "-actions", label: "" },
];

async function Accounts({ searchParams }: { searchParams: SearchParams }) {
  const params = flatten(await searchParams);
  const query = readTableQuery(params, ACCOUNT_SORT_KEYS, "signed");
  const focusId = uuidParam(params.account);
  const [{ rows, total, pages }, focus] = await Promise.all([
    getAccountTable(query),
    focusId ? getAccountDetail(focusId) : Promise.resolve(null),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <AccountDialogs
        key={focusId ?? "none"}
        focus={focus}
        closeHref={hrefWith(PATH, params, { account: null }, "accounts")}
      />
      <DataTable
        path={PATH}
        anchor="accounts"
        params={params}
        query={query}
        total={total}
        pages={pages}
        pageSize={PAGE_SIZE}
        columns={COLUMNS}
        noun="accounts"
        searchPlaceholder="Name, country code, plan or status"
        caption="All accounts."
        rows={rows.map((a) => ({
          id: a.id,
          cells: [
            <span key="name">
              <span className="font-bold">{a.name}</span>{" "}
              <span className="text-muted">{a.country}</span>
            </span>,
            <span key="plan" className="capitalize">
              {a.plan ?? "none"}
            </span>,
            a.status ? (
              <Badge key="status" color={SUB_BADGE[a.status]}>
                {a.status.replace("_", " ")}
              </Badge>
            ) : (
              <Badge key="status" color="white">
                canceled
              </Badge>
            ),
            a.mrr !== null && a.currency ? formatMoney(a.mrr, a.currency) : "–",
            a.seats ?? 0,
            <span key="active" className="whitespace-nowrap">
              {a.lastActiveAt ? formatDay(a.lastActiveAt) : "Never"}
            </span>,
            <span key="signed" className="whitespace-nowrap">
              {formatDay(a.createdAt)}
            </span>,
            <Link
              key="manage"
              href={hrefWith(PATH, params, { account: a.id }, "accounts")}
              scroll={false}
              rel="nofollow"
              className="font-bold text-accent underline underline-offset-4"
            >
              Manage<span className="sr-only"> {a.name}</span>
            </Link>,
          ],
        }))}
      />
    </div>
  );
}
