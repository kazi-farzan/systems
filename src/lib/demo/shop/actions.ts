"use server";
/**
 * Everything the Shop dashboard WRITES. Each action: rate limit → validate → write.
 *
 * Two ideas worth noticing:
 *  - Placing an order and taking the stock happen in ONE transaction (db.batch). The
 *    database's "stock >= 0" rule rejects the whole thing if any product would go below
 *    zero, so two people can't both buy the last one.
 *  - Status changes are "compare and set": UPDATE ... WHERE status = 'pending'. If someone
 *    else changed the order first, nothing matches and we say so, instead of overwriting.
 */
import { eq, inArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { updateTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { shopCustomers, shopOrderItems, shopOrders, shopProducts } from "@/db/schema";
import { seedShop } from "@/db/seed/shop";
import {
  assertRoomFor,
  GuardError,
  rateLimit,
  toActionError,
  type ActionResult,
} from "@/lib/demo/guard";
import {
  fieldErrors,
  formObject,
  intInput,
  moneyInput,
  optionalText,
  requiredText,
} from "@/lib/demo/validation";
import { MAX_LINES, SHOP_CURRENCIES, SHOP_LIMITS } from "./constants";

const WRITES_PER_MINUTE = 20;
const write = () => rateLimit("shop-write", WRITES_PER_MINUTE, 60);

/** Friendly words for the database's own rules, by constraint name. */
const DB_MESSAGES = {
  products_stock_check:
    "Not enough stock for one of those products. Lower the quantity or restock it first.",
  customers_email_unique:
    "A customer with that email already exists. Pick them from the list instead.",
  order_items_order_product_unique: "Each product can only appear once per order.",
};

// ── Products ─────────────────────────────────────────────────────────

const productSchema = z.object({
  name: requiredText(SHOP_LIMITS.name, "a product name"),
  description: optionalText(SHOP_LIMITS.description),
  price: moneyInput(1_000_000),
  currency: z.enum(SHOP_CURRENCIES, "Choose a currency."),
  stock: intInput(0, SHOP_LIMITS.stock, "stock"),
});

export async function saveProduct(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const raw = formObject(formData);
  const id = typeof raw.id === "string" && raw.id ? raw.id : null;
  if (id && !z.uuid().safeParse(id).success)
    return { ok: false, message: "That request wasn't valid." };
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return fieldErrors(parsed.error);

  try {
    await write();
    if (id) {
      const updated = await getDb()
        .update(shopProducts)
        .set(parsed.data)
        .where(eq(shopProducts.id, id))
        .returning({ id: shopProducts.id });
      if (updated.length === 0)
        throw new GuardError("That product no longer exists. It may have been reset.");
    } else {
      await assertRoomFor(shopProducts, "products");
      await getDb().insert(shopProducts).values(parsed.data);
    }
  } catch (err) {
    return toActionError(err, DB_MESSAGES);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: id ? "Product saved." : "Product added." };
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    await getDb().delete(shopProducts).where(eq(shopProducts.id, id));
  } catch (err) {
    return toActionError(err, {
      // The foreign key from order_items says no: old orders still point at this product.
      "23503":
        "This product is in past orders, and deleting it would break their history. Set its stock to 0 instead.",
    });
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Product deleted." };
}

/** The low-stock alert's quick fix: +20, in one atomic UPDATE (no read-then-write). */
export async function restockProduct(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    await getDb()
      .update(shopProducts)
      .set({ stock: sql`least(${shopProducts.stock} + 20, ${SHOP_LIMITS.stock})` })
      .where(eq(shopProducts.id, id));
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Restocked: 20 more on the shelf." };
}

// ── Orders ───────────────────────────────────────────────────────────

const lineFields = Object.fromEntries(
  Array.from({ length: MAX_LINES }, (_, i) => [
    [`product${i + 1}`, z.string().optional()],
    [`qty${i + 1}`, z.string().optional()],
  ]).flat(),
) as Record<string, z.ZodOptional<z.ZodString>>;

const orderSchema = z
  .object({
    customerId: z.string(),
    newName: optionalText(SHOP_LIMITS.name),
    newEmail: optionalText(SHOP_LIMITS.email).pipe(
      z.email("That email doesn't look right.").nullable(),
    ),
    newPhone: optionalText(SHOP_LIMITS.phone),
    ...lineFields,
  })
  .superRefine((v, ctx) => {
    if (v.customerId === "new") {
      if (!v.newName)
        ctx.addIssue({ code: "custom", path: ["newName"], message: "Enter the customer's name." });
      if (!v.newEmail)
        ctx.addIssue({
          code: "custom",
          path: ["newEmail"],
          message: "Shops need an email for the receipt.",
        });
    } else if (!z.uuid().safeParse(v.customerId).success) {
      ctx.addIssue({ code: "custom", path: ["customerId"], message: "Choose a customer." });
    }
  })
  .transform((v, ctx) => {
    const lines: { productId: string; quantity: number }[] = [];
    for (let i = 1; i <= MAX_LINES; i++) {
      const productId = (v as Record<string, string | undefined>)[`product${i}`];
      if (!productId) continue;
      const quantity = Number((v as Record<string, string | undefined>)[`qty${i}`]);
      if (!z.uuid().safeParse(productId).success) {
        ctx.addIssue({ code: "custom", path: [`product${i}`], message: "Choose a product." });
      } else if (!Number.isInteger(quantity) || quantity < 1 || quantity > SHOP_LIMITS.quantity) {
        ctx.addIssue({
          code: "custom",
          path: [`qty${i}`],
          message: `1 to ${SHOP_LIMITS.quantity}.`,
        });
      } else if (lines.some((l) => l.productId === productId)) {
        ctx.addIssue({ code: "custom", path: [`product${i}`], message: "Already in this order." });
      } else {
        lines.push({ productId, quantity });
      }
    }
    if (lines.length === 0) {
      ctx.addIssue({ code: "custom", path: ["product1"], message: "Add at least one product." });
    }
    return { ...v, lines };
  });

export async function createOrder(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = orderSchema.safeParse(formObject(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;
  const db = getDb();

  try {
    await write();
    await assertRoomFor(shopOrders, "orders");
    await assertRoomFor(shopOrderItems, "order lines");

    // Prices come from the database, never from the form (a visitor could edit those).
    const products = await db
      .select({ id: shopProducts.id, price: shopProducts.price, currency: shopProducts.currency })
      .from(shopProducts)
      .where(
        inArray(
          shopProducts.id,
          input.lines.map((l) => l.productId),
        ),
      );
    if (products.length !== input.lines.length) {
      throw new GuardError("One of those products no longer exists. Refresh and try again.");
    }
    const currencies = new Set(products.map((p) => p.currency));
    if (currencies.size > 1) {
      throw new GuardError("One order can't mix INR and USD products. Split it into two orders.");
    }
    const price = new Map(products.map((p) => [p.id, p.price]));
    const total = input.lines.reduce((n, l) => n + price.get(l.productId)! * l.quantity, 0);

    // Ids made here, so every statement in the batch can refer to them.
    const orderId = crypto.randomUUID();
    const customerId = input.customerId === "new" ? crypto.randomUUID() : input.customerId;

    // ONE transaction: customer, order, lines and stock all happen, or none of them do.
    const statements: BatchItem<"pg">[] = [];
    if (input.customerId === "new") {
      await assertRoomFor(shopCustomers, "customers");
      statements.push(
        db.insert(shopCustomers).values({
          id: customerId,
          name: input.newName!,
          email: input.newEmail!,
          phone: input.newPhone,
        }),
      );
    }
    statements.push(
      db
        .insert(shopOrders)
        .values({ id: orderId, customerId, total, currency: [...currencies][0] }),
      db.insert(shopOrderItems).values(
        input.lines.map((l) => ({
          orderId,
          productId: l.productId,
          quantity: l.quantity,
          unitPrice: price.get(l.productId)!,
        })),
      ),
      // stock - n: if that goes below zero, products_stock_check fails and EVERYTHING
      // above is rolled back.
      ...input.lines.map((l) =>
        db
          .update(shopProducts)
          .set({ stock: sql`${shopProducts.stock} - ${l.quantity}` })
          .where(eq(shopProducts.id, l.productId)),
      ),
    );
    await db.batch(statements as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
  } catch (err) {
    return toActionError(err, DB_MESSAGES);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Order placed. It starts as pending." };
}

const MOVES = {
  paid: { from: "pending", stamp: "paidAt", done: "Marked as paid." },
  shipped: { from: "paid", stamp: "shippedAt", done: "Marked as shipped." },
} as const;

/** pending → paid, or paid → shipped. Nothing else. */
export async function advanceOrder(id: string, to: keyof typeof MOVES): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), to: z.enum(["paid", "shipped"]) }).safeParse({ id, to });
  if (!parsed.success) return { ok: false, message: "That request wasn't valid." };
  const move = MOVES[to];
  try {
    await write();
    const changed = await getDb()
      .update(shopOrders)
      // now() = the database's clock, so every timestamp comes from one place.
      .set({ status: to, [move.stamp]: sql`now()` })
      // Compare and set: only if it's STILL in the status we expect.
      .where(sql`${shopOrders.id} = ${id} and ${shopOrders.status} = ${move.from}`)
      .returning({ id: shopOrders.id });
    if (changed.length === 0) {
      throw new GuardError(
        `Only ${move.from} orders can be marked ${to}. Someone may have changed it already.`,
      );
    }
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: move.done };
}

/**
 * Cancel a pending or paid order and put its items back on the shelf, in ONE SQL
 * statement. If two people cancel at once, the second finds nothing to cancel, so
 * the stock is only returned once.
 */
export async function cancelOrder(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    const result = await getDb().execute<{ cancelled: number }>(sql`
      with cancelled as (
        update shop.orders set status = 'cancelled'
        where id = ${id} and status in ('pending', 'paid')
        returning id
      ), restocked as (
        update shop.products p set stock = p.stock + oi.quantity
        from shop.order_items oi
        where oi.order_id in (select id from cancelled) and oi.product_id = p.id
        returning p.id
      )
      select (select count(*) from cancelled)::int as cancelled,
             (select count(*) from restocked)::int as restocked`);
    if (!result.rows[0]?.cancelled) {
      throw new GuardError("Only pending or paid orders can be cancelled. Shipped is final.");
    }
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Order cancelled and its items returned to stock." };
}

/** Delete an order (its lines go with it). Unshipped items go back on the shelf. */
export async function deleteOrder(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await write();
    await getDb().execute(sql`
      with removed as (
        delete from shop.orders where id = ${id} returning id, status
      ), restocked as (
        update shop.products p set stock = p.stock + oi.quantity
        from shop.order_items oi join removed r on r.id = oi.order_id
        where r.status in ('pending', 'paid') and oi.product_id = p.id
        returning p.id
      )
      select count(*) from restocked`);
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Order deleted." };
}

export async function resetShopDemo(): Promise<ActionResult> {
  try {
    await rateLimit("shop-reset", 3, 600);
    await seedShop(getDb());
  } catch (err) {
    return toActionError(err);
  }
  updateTag(DEMO_TAG.shop);
  return { ok: true, message: "Demo data reset: a fresh month of orders." };
}
