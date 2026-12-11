/**
 * Everything the Shop dashboard READS. Server only.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  sum,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/db";
import { shopCustomers, shopOrderItems, shopOrders, shopProducts } from "@/db/schema";
import type { TableQuery } from "@/lib/demo/params";
import { addDays, dayKey } from "@/lib/demo/time";
import { LOW_STOCK, ORDER_STATUSES, type ShopCurrency } from "./constants";

const DAY_MS = 24 * 60 * 60_000;
/** Money that has actually come in: paid orders, shipped or not. */
const EARNED = inArray(shopOrders.status, ["paid", "shipped"]);

/** The headline numbers, the two charts and the low-stock list. */
export async function getShopStats() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.shop);
  const now = new Date(); // inside the cache: "now" is when this entry was filled
  const db = getDb();
  const monthAgo = new Date(now.getTime() - 30 * DAY_MS);
  const today = dayKey(now);
  const firstDay = addDays(today, -13);
  const shopDay = sql<string>`to_char(${shopOrders.createdAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;

  const [revenueRows, statusRows, perDayRows, lowStock] = await Promise.all([
    db
      .select({
        currency: shopOrders.currency,
        total: sum(shopOrders.total).mapWith(Number),
        n: count(),
      })
      .from(shopOrders)
      .where(and(EARNED, gte(shopOrders.createdAt, monthAgo)))
      .groupBy(shopOrders.currency),
    db
      .select({ status: shopOrders.status, n: count() })
      .from(shopOrders)
      .where(gte(shopOrders.createdAt, monthAgo))
      .groupBy(shopOrders.status),
    db
      .select({ day: shopDay, total: sum(shopOrders.total).mapWith(Number) })
      .from(shopOrders)
      .where(
        and(
          EARNED,
          eq(shopOrders.currency, "INR"),
          gte(shopOrders.createdAt, new Date(now.getTime() - 15 * DAY_MS)),
        ),
      )
      .groupBy(shopDay),
    db
      .select({ id: shopProducts.id, name: shopProducts.name, stock: shopProducts.stock })
      .from(shopProducts)
      .where(lte(shopProducts.stock, LOW_STOCK))
      .orderBy(asc(shopProducts.stock), asc(shopProducts.name)),
  ]);

  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<
    (typeof ORDER_STATUSES)[number],
    number
  >;
  for (const r of statusRows) byStatus[r.status] = r.n;

  return {
    revenue: revenueRows as { currency: ShopCurrency; total: number; n: number }[],
    byStatus,
    ordersThisMonth: byStatus.pending + byStatus.paid + byStatus.shipped,
    revenuePerDay: Array.from({ length: 14 }, (_, i) => {
      const day = addDays(firstDay, i);
      return { day, total: perDayRows.find((r) => r.day === day)?.total ?? 0 };
    }),
    lowStock,
  };
}

/** Choices for the new-order form, and the product list. */
export async function getShopOptions() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.shop);
  const db = getDb();
  const [products, customers] = await Promise.all([
    db
      .select({
        id: shopProducts.id,
        name: shopProducts.name,
        description: shopProducts.description,
        price: shopProducts.price,
        currency: shopProducts.currency,
        stock: shopProducts.stock,
      })
      .from(shopProducts)
      .orderBy(asc(shopProducts.name)),
    db
      .select({ id: shopCustomers.id, name: shopCustomers.name, email: shopCustomers.email })
      .from(shopCustomers)
      .orderBy(asc(shopCustomers.name)),
  ]);
  return { products, customers };
}
export type ShopOptions = Awaited<ReturnType<typeof getShopOptions>>;
export type ShopProduct = ShopOptions["products"][number];

/** One order with its customer and lines, for the order dialog. */
export async function getOrderDetail(id: string) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.shop);
  const db = getDb();
  const [[order], items] = await Promise.all([
    db
      .select({
        id: shopOrders.id,
        status: shopOrders.status,
        total: shopOrders.total,
        currency: shopOrders.currency,
        createdAt: shopOrders.createdAt,
        paidAt: shopOrders.paidAt,
        shippedAt: shopOrders.shippedAt,
        customerName: shopCustomers.name,
        customerEmail: shopCustomers.email,
      })
      .from(shopOrders)
      .innerJoin(shopCustomers, eq(shopOrders.customerId, shopCustomers.id))
      .where(eq(shopOrders.id, id))
      .limit(1),
    db
      .select({
        productName: shopProducts.name,
        quantity: shopOrderItems.quantity,
        unitPrice: shopOrderItems.unitPrice,
      })
      .from(shopOrderItems)
      .innerJoin(shopProducts, eq(shopOrderItems.productId, shopProducts.id))
      .where(eq(shopOrderItems.orderId, id))
      .orderBy(asc(shopProducts.name)),
  ]);
  return order ? { ...order, items } : null;
}
export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>;

// ── Orders table: search, sort, pagination ───────────────────────────

export const PAGE_SIZE = 10;

const SORTS = {
  placed: shopOrders.createdAt,
  customer: shopCustomers.name,
  status: shopOrders.status,
  total: shopOrders.total,
} as const;
export type OrderSortKey = keyof typeof SORTS;
export const ORDER_SORT_KEYS = Object.keys(SORTS) as OrderSortKey[];

export async function getOrderTable({ q, sort, dir, page }: TableQuery<OrderSortKey>) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.shop);
  const db = getDb();
  const term = q.trim();
  const where: SQL | undefined = term
    ? or(
        ilike(shopCustomers.name, `%${term}%`),
        ilike(shopCustomers.email, `%${term}%`),
        ilike(shopOrders.status, `%${term}%`),
      )
    : undefined;
  const order = dir === "asc" ? asc(SORTS[sort]) : desc(SORTS[sort]);
  // How many lines each order has, counted in the database.
  const lines = db
    .select({ orderId: shopOrderItems.orderId, n: count().as("n") })
    .from(shopOrderItems)
    .groupBy(shopOrderItems.orderId)
    .as("lines");

  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        id: shopOrders.id,
        createdAt: shopOrders.createdAt,
        status: shopOrders.status,
        total: shopOrders.total,
        currency: shopOrders.currency,
        customerName: shopCustomers.name,
        lines: lines.n,
      })
      .from(shopOrders)
      .innerJoin(shopCustomers, eq(shopOrders.customerId, shopCustomers.id))
      .leftJoin(lines, eq(lines.orderId, shopOrders.id))
      .where(where)
      .orderBy(order, desc(shopOrders.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(shopOrders)
      .innerJoin(shopCustomers, eq(shopOrders.customerId, shopCustomers.id))
      .where(where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
