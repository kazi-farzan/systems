/**
 * The Shop demo's tables, in their own Postgres schema "shop".
 *
 * Rules the database enforces (so no bug in the app can break them):
 *   - stock can never go below zero (products_stock_check), which is what stops
 *     two shoppers buying the last item at the same moment
 *   - an order's timestamps match its status (a shipped order must have been paid)
 *   - each product appears at most once per order
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgSchema,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Relative path (not "@/..."): drizzle-kit loads this file outside Next.js.
import { SHOP_LIMITS, type OrderStatus, type ShopCurrency } from "../../lib/demo/shop/constants";

export const shopSchema = pgSchema("shop");

export const shopProducts = shopSchema.table(
  "products",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: varchar({ length: SHOP_LIMITS.name }).notNull(),
    description: varchar({ length: SHOP_LIMITS.description }),
    /** Smallest currency unit: paise or cents. */
    price: bigint({ mode: "number" }).notNull(),
    currency: varchar({ length: 3 }).$type<ShopCurrency>().notNull().default("INR"),
    stock: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("products_price_check", sql`${t.price} >= 0`),
    check("products_stock_check", sql`${t.stock} >= 0`),
    check("products_currency_check", sql`${t.currency} in ('INR', 'USD')`),
  ],
);

export const shopCustomers = shopSchema.table("customers", {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: SHOP_LIMITS.name }).notNull(),
  email: varchar({ length: SHOP_LIMITS.email }).notNull().unique(),
  phone: varchar({ length: SHOP_LIMITS.phone }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const shopOrders = shopSchema.table(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    customerId: uuid()
      .notNull()
      .references(() => shopCustomers.id),
    status: varchar({ length: 10 }).$type<OrderStatus>().notNull().default("pending"),
    /** Sum of the order's lines, stored so reports don't re-add every line. */
    total: bigint({ mode: "number" }).notNull(),
    currency: varchar({ length: 3 }).$type<ShopCurrency>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp({ withTimezone: true }),
    shippedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    check("orders_status_check", sql`${t.status} in ('pending', 'paid', 'shipped', 'cancelled')`),
    check("orders_total_check", sql`${t.total} >= 0`),
    check("orders_currency_check", sql`${t.currency} in ('INR', 'USD')`),
    // Paid and shipped orders carry the moment it happened; shipping needs payment first.
    check(
      "orders_paid_at_check",
      sql`${t.status} not in ('paid', 'shipped') or ${t.paidAt} is not null`,
    ),
    check("orders_shipped_at_check", sql`(${t.status} = 'shipped') = (${t.shippedAt} is not null)`),
    index("orders_created_at_idx").on(t.createdAt),
    index("orders_customer_id_idx").on(t.customerId),
  ],
);

export const shopOrderItems = shopSchema.table(
  "order_items",
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => shopOrders.id, { onDelete: "cascade" }),
    // No cascade: a product that appears in orders can't be deleted (history stays intact).
    productId: uuid()
      .notNull()
      .references(() => shopProducts.id),
    quantity: integer().notNull(),
    /** The price when ordered: later price changes don't rewrite old orders. */
    unitPrice: bigint({ mode: "number" }).notNull(),
  },
  (t) => [
    unique("order_items_order_product_unique").on(t.orderId, t.productId),
    check("order_items_quantity_check", sql`${t.quantity} > 0`),
    check("order_items_unit_price_check", sql`${t.unitPrice} >= 0`),
    index("order_items_product_id_idx").on(t.productId),
  ],
);
