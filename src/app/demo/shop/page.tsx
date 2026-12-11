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
import { resetShopDemo } from "@/lib/demo/shop/actions";
import {
  ORDER_SORT_KEYS,
  PAGE_SIZE,
  getOrderDetail,
  getOrderTable,
  getShopOptions,
  getShopStats,
  type OrderSortKey,
} from "@/lib/demo/shop/queries";
import { atStudioTime, formatDay } from "@/lib/demo/time";
import { ORDER_BADGE, OrderDialogs } from "./OrderDialogs";
import { LowStockAlert, ProductsPanel } from "./ProductsPanel";
import { ShopCharts } from "./ShopCharts";

export const metadata: Metadata = {
  title: "Shop demo",
  // Every ?sort=/?page=/?order= variant is the same page: search engines index only this URL.
  alternates: { canonical: "/demo/shop" },
  description:
    "A live shop dashboard on a real Postgres database: products, orders that move pending → paid → shipped, revenue and low-stock alerts.",
};

const PATH = "/demo/shop";

export default function ShopDemoPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Container className="flex flex-col gap-10">
      <DemoHeader title="Shop dashboard" presetId="ecommerce" reset={resetShopDemo}>
        <p>
          Kaagaz &amp; Co, a small Indian homeware shop that ships a few gift boxes abroad. Place an
          order, move it from pending to paid to shipped, and watch the stock go down. Try ordering
          more than there is: the database refuses, and nothing is half-saved.
        </p>
      </DemoHeader>

      <DemoSection id="overview" title="The last 30 days">
        <Suspense fallback={<StatsFallback />}>
          <Stats />
        </Suspense>
      </DemoSection>

      <DemoSection id="orders" title="Orders">
        <Suspense fallback={<p className="text-muted">Loading orders…</p>}>
          <Orders searchParams={searchParams} />
        </Suspense>
      </DemoSection>

      <DemoSection id="products" title="Products">
        <Suspense fallback={<p className="text-muted">Loading products…</p>}>
          <Products />
        </Suspense>
      </DemoSection>

      <HowItWorks preset={PRESET_BY_ID.ecommerce} schema="shop">
        <Card>
          <CardTitle level={3}>How overselling is prevented</CardTitle>
          <p>
            Two shoppers can both see &ldquo;1 left&rdquo; and press Buy at the same moment. So the
            app doesn&apos;t check stock and then save; it lets the database guard it:
          </p>
          <SqlBlock>{`-- a rule on the table:
CHECK (stock >= 0)

-- placing an order is ONE transaction:
BEGIN;
  INSERT INTO shop.orders ...;
  INSERT INTO shop.order_items ...;
  UPDATE shop.products SET stock = stock - 2 WHERE id = ...;
COMMIT;`}</SqlBlock>
          <p className="mt-3">
            If the stock would go below zero, the CHECK fails and the <strong>whole</strong>{" "}
            transaction is undone: no order, no lines, no stock change. Status changes work the same
            way: <code>UPDATE ... WHERE status = &apos;pending&apos;</code> only matches if nobody
            moved the order first, so an order can never skip a step or go backwards.
          </p>
        </Card>
      </HowItWorks>
    </Container>
  );
}

// ── Live sections ────────────────────────────────────────────────────

const STAT_LABELS = ["Revenue", "Orders", "Waiting to ship", "Low stock"];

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
  const stats = await getShopStats();
  const inr = stats.revenue.find((r) => r.currency === "INR");
  const usd = stats.revenue.find((r) => r.currency === "USD");

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={STAT_LABELS[0]}
          value={formatMoney(inr?.total ?? 0, "INR")}
          detail={`plus ${formatMoney(usd?.total ?? 0, "USD")} from international orders`}
        />
        <StatTile
          label={STAT_LABELS[1]}
          value={stats.ordersThisMonth}
          detail={`${stats.byStatus.cancelled} cancelled, not counted`}
          shadow="purple"
        />
        <StatTile
          label={STAT_LABELS[2]}
          value={stats.byStatus.paid}
          detail={`Paid, not shipped yet. ${stats.byStatus.pending} still pending payment.`}
          shadow="black"
        />
        <StatTile
          label={STAT_LABELS[3]}
          value={stats.lowStock.length}
          detail={stats.lowStock.length ? "Products running out, see below" : "All well stocked"}
          shadow="pink"
        />
      </div>
      <LowStockAlert items={stats.lowStock} />
      <ShopCharts
        perDay={stats.revenuePerDay.map((d) => ({
          label: formatDay(atStudioTime(d.day, 720)).replace(/^\w+, /, ""),
          total: d.total,
        }))}
        perStatus={(["pending", "paid", "shipped", "cancelled"] as const).map((s) => ({
          status: s,
          n: stats.byStatus[s],
        }))}
      />
    </div>
  );
}

const COLUMNS: DataColumn<OrderSortKey>[] = [
  { key: "placed", label: "Placed" },
  { key: "customer", label: "Customer" },
  { key: "-lines", label: "Lines", numeric: true },
  { key: "status", label: "Status" },
  { key: "total", label: "Total", numeric: true },
  { key: "-actions", label: "" },
];

async function Orders({ searchParams }: { searchParams: SearchParams }) {
  const params = flatten(await searchParams);
  const query = readTableQuery(params, ORDER_SORT_KEYS, "placed");
  const focusId = uuidParam(params.order);
  const [{ rows, total, pages }, options, focus] = await Promise.all([
    getOrderTable(query),
    getShopOptions(),
    focusId ? getOrderDetail(focusId) : Promise.resolve(null),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <OrderDialogs
        // A different ?order= gives a fresh component, so the dialog opens for it.
        key={focusId ?? "none"}
        options={options}
        focus={focus}
        closeHref={hrefWith(PATH, params, { order: null }, "orders")}
      />
      <DataTable
        path={PATH}
        anchor="orders"
        params={params}
        query={query}
        total={total}
        pages={pages}
        pageSize={PAGE_SIZE}
        columns={COLUMNS}
        noun="orders"
        searchPlaceholder="Customer name, email or status"
        caption="All orders."
        rows={rows.map((o) => ({
          id: o.id,
          cells: [
            <span key="placed" className="whitespace-nowrap tabular-nums">
              {formatDay(o.createdAt)}
            </span>,
            o.customerName,
            o.lines ?? 0,
            <Badge key="status" color={ORDER_BADGE[o.status]}>
              {o.status}
            </Badge>,
            formatMoney(o.total, o.currency),
            <Link
              key="manage"
              href={hrefWith(PATH, params, { order: o.id }, "orders")}
              scroll={false}
              rel="nofollow"
              className="font-bold text-accent underline underline-offset-4"
            >
              Manage<span className="sr-only"> order for {o.customerName}</span>
            </Link>,
          ],
        }))}
      />
    </div>
  );
}

async function Products() {
  const { products } = await getShopOptions();
  return <ProductsPanel products={products} />;
}
