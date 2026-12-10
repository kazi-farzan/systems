import type { Metadata } from "next";
import { SqlBlock } from "@/components/demo/DemoChrome";
import { DemoCard } from "@/components/demo/DemoCard";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { Card, CardTitle } from "@/components/ui/Card";
import { DEMOS } from "@/data/demos";
import { MAX_ROWS } from "@/lib/demo/guard";

export const metadata: Metadata = {
  title: "Live demos",
  description:
    "Four working dashboards (booking, shop, SaaS metrics and an agency CRM) on one real Postgres database. Add, edit and delete data; it resets daily.",
};

export default function DemoIndexPage() {
  return (
    <Container className="flex flex-col gap-10">
      <Card shadow="purple" as="header" className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Badge color="teal" tilt="left">
            Live
          </Badge>
          <Badge color="white">Real Postgres on Neon</Badge>
        </div>
        <h1 className="text-big leading-tight font-extrabold">Live demos</h1>
        <p className="max-w-prose">
          Four small businesses, four working dashboards. They read and write a real database, so go
          ahead: add an order, drag a lead, cancel a booking. Each one is a public sandbox that
          resets itself every day, and has a &ldquo;Reset demo data&rdquo; button if you break it
          first.
        </p>
      </Card>

      <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {DEMOS.map((d) => (
          <li key={d.slug}>
            <DemoCard demo={d} headingLevel={2} />
          </li>
        ))}
      </ul>

      <section aria-labelledby="shared-title" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card shadow="teal">
          <CardTitle id="shared-title">One database, four schemas</CardTitle>
          <p>
            All four demos share one free Postgres database on Neon. Each lives in its own{" "}
            <strong>schema</strong>, a named folder of tables, so the shop&apos;s{" "}
            <code>customers</code> never mixes with the booking studio&apos;s <code>customers</code>
            :
          </p>
          <SqlBlock>{`neondb
├─ shop      products, customers, orders, order_items
├─ booking   services, staff, customers, bookings
├─ saas      accounts, users, subscriptions, events
├─ crm       clients, leads, campaigns, campaign_metrics
└─ guard     rate_limits  (shared guardrails)`}</SqlBlock>
          <p className="mt-3">
            Resetting a demo wipes and refills only its own schema, in one transaction.
          </p>
        </Card>
        <Card shadow="pink">
          <CardTitle level={2}>Safe to play with</CardTitle>
          <ul className="flex list-inside list-['✓_'] flex-col gap-2">
            <li>Every input is checked on the server (Zod), never trusted from the browser.</li>
            <li>Each table stops at {MAX_ROWS} rows, so the demo stays small and free.</li>
            <li>Each visitor gets a limited number of changes per minute.</li>
            <li>A scheduled job resets every demo once a day.</li>
            <li>
              The database password stays on the server. The browser only ever sees the results.
            </li>
          </ul>
        </Card>
      </section>
    </Container>
  );
}
