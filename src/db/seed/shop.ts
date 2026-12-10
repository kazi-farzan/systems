/**
 * Fake but realistic data for the Shop demo: "Kaagaz & Co", an Indian homeware and
 * stationery store that also ships a few items abroad (priced in USD).
 * Orders cover the last 30 days, so the revenue chart always has a full month.
 */
import { fakerEN_GB, fakerEN_IN, fakerEN_US, type Faker } from "@faker-js/faker";
import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { shopCustomers, shopOrderItems, shopOrders, shopProducts } from "@/db/schema";
import type { OrderStatus, ShopCurrency } from "@/lib/demo/shop/constants";
import { dayKey } from "@/lib/demo/time";

const DAY_MS = 24 * 60 * 60_000;

type Product = typeof shopProducts.$inferInsert & {
  id: string;
  price: number;
  currency: ShopCurrency;
};
type Customer = typeof shopCustomers.$inferInsert & { id: string; email: string };
type Order = typeof shopOrders.$inferInsert & { id: string };
type Item = typeof shopOrderItems.$inferInsert;

// [name, description, price in rupees or dollars, currency]
const PRODUCTS: [string, string, number, ShopCurrency][] = [
  ["Block-print cotton cushion", "Hand block-printed in Jaipur, 45 × 45 cm", 899, "INR"],
  ["Brass diya set (4)", "Polished brass oil lamps", 1_299, "INR"],
  ["Handmade paper journal", "A5, 120 pages of cotton-rag paper", 449, "INR"],
  ["Terracotta planter", "Medium, with drainage hole", 650, "INR"],
  ["Indigo table runner", "Natural indigo dye, 180 cm", 1_150, "INR"],
  ["Masala chai tin", "250 g Assam blend with spices", 380, "INR"],
  ["Copper water bottle", "1 litre, leak-proof lid", 1_499, "INR"],
  ["Kalamkari tote bag", "Hand-painted canvas tote", 799, "INR"],
  ["Sheesham wood coasters (6)", "With a stand", 549, "INR"],
  ["Jute floor mat", "60 × 90 cm, braided", 999, "INR"],
  ["Fountain pen, ebonite", "Hand-turned, medium nib", 2_250, "INR"],
  ["Ink bottle, monsoon blue", "40 ml", 320, "INR"],
  ["Madhubani greeting cards (5)", "Folk-art prints with envelopes", 299, "INR"],
  ["Ceramic chai cups (2)", "Kulhad-style, glazed", 699, "INR"],
  ["Pashmina-blend scarf", "Soft wool blend, 200 × 70 cm", 2_899, "INR"],
  ["Sandalwood incense (40)", "Hand-rolled sticks", 199, "INR"],
  ["Desk calendar 2027", "Illustrated, recycled card", 350, "INR"],
  ["Linen apron", "Adjustable neck strap", 1_050, "INR"],
  ["Gift box: chai lover", "Tin, two cups and biscuits (ships worldwide)", 39, "USD"],
  ["Gift box: stationery", "Journal, pen and ink (ships worldwide)", 55, "USD"],
  ["Block-print cushion pair", "Two cushions (ships worldwide)", 32, "USD"],
  ["Brass diya gift set", "Four lamps, gift-wrapped (ships worldwide)", 28, "USD"],
];

function fakeCustomer(f: Faker, indian: boolean, now: Date, n: number): Customer {
  const first = f.person.firstName();
  const last = f.person.lastName();
  return {
    id: crypto.randomUUID(),
    name: `${first} ${last}`,
    // The number keeps emails unique (email is UNIQUE); example.com can never reach a real inbox.
    email: `${first}.${last}${n}@example.com`.toLowerCase().replace(/[^a-z0-9.@]/g, ""),
    phone: indian
      ? `+91 ${f.helpers.arrayElement(["7", "8", "9"])}${f.string.numeric(4)} ${f.string.numeric(5)}`
      : f.phone.number({ style: "international" }),
    createdAt: new Date(now.getTime() - f.number.int({ min: 31, max: 200 }) * DAY_MS),
  };
}

export function buildShopSeed(now = new Date()) {
  const seed = Number(dayKey(now).replaceAll("-", "")) + 1;
  for (const f of [fakerEN_IN, fakerEN_US, fakerEN_GB]) f.seed(seed);
  const rand = fakerEN_IN;

  const products: Product[] = PRODUCTS.map(([name, description, major, currency], i) => ({
    id: crypto.randomUUID(),
    name,
    description,
    price: major * 100,
    currency,
    // A few are always running low, so the alert has something to show.
    stock: i % 6 === 2 ? rand.number.int({ min: 0, max: 4 }) : rand.number.int({ min: 8, max: 60 }),
    createdAt: new Date(now.getTime() - 120 * DAY_MS),
  }));
  const inr = products.filter((p) => p.currency === "INR");
  const usd = products.filter((p) => p.currency === "USD");

  const customers: Customer[] = [
    ...Array.from({ length: 50 }, (_, i) => fakeCustomer(fakerEN_IN, true, now, i)),
    ...Array.from({ length: 8 }, (_, i) => fakeCustomer(fakerEN_US, false, now, 50 + i)),
    ...Array.from({ length: 7 }, (_, i) => fakeCustomer(fakerEN_GB, false, now, 58 + i)),
  ];
  const indian = customers.slice(0, 50);
  const abroad = customers.slice(50);

  const orders: Order[] = [];
  const items: Item[] = [];
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const perDay = rand.number.int({ min: 2, max: 7 });
    for (let k = 0; k < perDay; k++) {
      const createdAt = new Date(
        now.getTime() - daysAgo * DAY_MS - rand.number.int({ min: 0, max: 20 * 60 }) * 60_000,
      );
      if (createdAt > now) continue;
      const international = rand.number.int({ min: 1, max: 6 }) === 1;
      const customer = rand.helpers.arrayElement(international ? abroad : indian);
      const pool = international ? usd : inr;
      const lines = rand.helpers.arrayElements(pool, { min: 1, max: 3 });

      // Older orders have moved further along: pending → paid → shipped.
      const ageDays = (now.getTime() - createdAt.getTime()) / DAY_MS;
      const roll = rand.number.int({ min: 1, max: 100 });
      let status: OrderStatus;
      if (roll <= 7) status = "cancelled";
      else if (ageDays > 4) status = "shipped";
      else if (ageDays > 1) status = roll <= 60 ? "shipped" : "paid";
      else status = roll <= 45 ? "pending" : "paid";

      const paid =
        status === "paid" || status === "shipped" || (status === "cancelled" && roll <= 3);
      const paidAt = paid ? new Date(createdAt.getTime() + 20 * 60_000) : null;
      const shippedAt =
        status === "shipped"
          ? new Date(
              Math.min(
                now.getTime(),
                createdAt.getTime() + rand.number.int({ min: 1, max: 3 }) * DAY_MS,
              ),
            )
          : null;

      const id = crypto.randomUUID();
      let total = 0;
      for (const p of lines) {
        const quantity = rand.number.int({ min: 1, max: 3 });
        total += p.price * quantity;
        items.push({ orderId: id, productId: p.id, quantity, unitPrice: p.price });
      }
      orders.push({
        id,
        customerId: customer.id,
        status,
        total,
        currency: international ? "USD" : "INR",
        createdAt,
        paidAt,
        shippedAt,
      });
    }
  }

  return { products, customers, orders, items };
}

/** Wipe the shop schema and fill it again, as ONE transaction. */
export async function seedShop(db: Db, now = new Date()) {
  const data = buildShopSeed(now);
  await db.batch([
    db.execute(sql`truncate table shop.order_items, shop.orders, shop.customers, shop.products`),
    db.insert(shopProducts).values(data.products),
    db.insert(shopCustomers).values(data.customers),
    db.insert(shopOrders).values(data.orders),
    db.insert(shopOrderItems).values(data.items),
  ]);
  return {
    products: data.products.length,
    customers: data.customers.length,
    orders: data.orders.length,
    order_items: data.items.length,
  };
}
