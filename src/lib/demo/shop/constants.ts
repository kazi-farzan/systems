/**
 * Shop demo constants shared by the database schema (server) and the forms (browser).
 */

export const ORDER_STATUSES = ["pending", "paid", "shipped", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The only moves an order may make. Anything else is refused. */
export const NEXT_STATUS = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
} as const satisfies Record<OrderStatus, readonly OrderStatus[]>;

export const SHOP_CURRENCIES = ["INR", "USD"] as const;
export type ShopCurrency = (typeof SHOP_CURRENCIES)[number];

/** At or below this many in stock, a product shows up in the low-stock alert. */
export const LOW_STOCK = 5;

/** Most product lines one order can have in the demo form. */
export const MAX_LINES = 3;

export const SHOP_LIMITS = {
  name: 80,
  description: 300,
  email: 254,
  phone: 30,
  stock: 10_000,
  quantity: 20,
} as const;
