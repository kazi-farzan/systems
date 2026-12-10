"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormMessage } from "@/components/demo/FormMessage";
import { useDemoForm, useQuickAction } from "@/components/demo/useDemoForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input, Select } from "@/components/ui/Input";
import { formatMoney } from "@/lib/demo/money";
import { advanceOrder, cancelOrder, createOrder, deleteOrder } from "@/lib/demo/shop/actions";
import { MAX_LINES, NEXT_STATUS, SHOP_LIMITS } from "@/lib/demo/shop/constants";
import type { OrderDetail, ShopOptions } from "@/lib/demo/shop/queries";
import { formatDay, formatTime } from "@/lib/demo/time";

export const ORDER_BADGE = {
  pending: "yellow",
  paid: "purple",
  shipped: "teal",
  cancelled: "pink",
} as const;

/**
 * "New order" button + dialog, and the dialog for one existing order. The existing one
 * opens from the table's "Manage" link (?order=<id> in the URL).
 */
export function OrderDialogs({
  options,
  focus,
  closeHref,
}: {
  options: ShopOptions;
  focus: OrderDetail | null;
  /** The current URL without ?order=, for when the dialog closes. */
  closeHref: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(0); // 0 = closed; otherwise a fresh form key
  const [showFocus, setShowFocus] = useState(focus !== null);

  function closeFocus() {
    setShowFocus(false);
    router.replace(closeHref, { scroll: false });
  }

  return (
    <>
      <div>
        <Button onClick={() => setCreating((n) => n + 1)}>+ New order</Button>
      </div>

      <Dialog open={creating > 0} onClose={() => setCreating(0)} title="New order">
        {creating > 0 && (
          <OrderForm key={creating} options={options} onDone={() => setCreating(0)} />
        )}
      </Dialog>

      {focus && (
        <Dialog open={showFocus} onClose={closeFocus} title="Order details">
          <OrderPanel order={focus} onDone={closeFocus} />
        </Dialog>
      )}
    </>
  );
}

function OrderForm({ options, onDone }: { options: ShopOptions; onDone: () => void }) {
  const { state, pending, onSubmit, err } = useDemoForm(createOrder, onDone);
  const [customerId, setCustomerId] = useState(options.customers[0]?.id ?? "new");

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Select
        label="Customer"
        name="customerId"
        value={customerId}
        onChange={(e) => setCustomerId(e.target.value)}
        error={err("customerId")}
      >
        <option value="new">+ New customer…</option>
        {options.customers.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name} ({c.email})
          </option>
        ))}
      </Select>

      {customerId === "new" && (
        <fieldset className="flex flex-col gap-4 border-2 border-ink p-3">
          <legend className="px-1 font-bold">New customer</legend>
          <Input
            label="Name"
            name="newName"
            maxLength={SHOP_LIMITS.name}
            error={err("newName")}
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Email"
              name="newEmail"
              type="email"
              maxLength={SHOP_LIMITS.email}
              error={err("newEmail")}
              required
            />
            <Input
              label="Phone (optional)"
              name="newPhone"
              type="tel"
              maxLength={SHOP_LIMITS.phone}
              error={err("newPhone")}
            />
          </div>
        </fieldset>
      )}

      <fieldset className="flex flex-col gap-3 border-2 border-ink p-3">
        <legend className="px-1 font-bold">Products (one currency per order)</legend>
        {Array.from({ length: MAX_LINES }, (_, i) => (
          <div key={i} className="grid grid-cols-[1fr_6rem] gap-3">
            <Select
              label={`Product ${i + 1}${i > 0 ? " (optional)" : ""}`}
              name={`product${i + 1}`}
              defaultValue={i === 0 ? options.products.find((p) => p.stock > 0)?.id : ""}
              error={err(`product${i + 1}`)}
            >
              {i > 0 && <option value="">None</option>}
              {options.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {formatMoney(p.price, p.currency)} · {p.stock} left
                </option>
              ))}
            </Select>
            <Input
              label="Qty"
              name={`qty${i + 1}`}
              type="number"
              min={1}
              max={SHOP_LIMITS.quantity}
              defaultValue={1}
              error={err(`qty${i + 1}`)}
            />
          </div>
        ))}
        <p className="text-muted">
          Prices are read from the database when you place the order, never taken from this form.
        </p>
      </fieldset>

      <FormMessage state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Placing…" : "Place order"}
        </Button>
      </div>
    </form>
  );
}

function OrderPanel({ order, onDone }: { order: OrderDetail; onDone: () => void }) {
  const { busy, run } = useQuickAction(onDone);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const next = NEXT_STATUS[order.status] as readonly string[];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color={ORDER_BADGE[order.status]}>{order.status}</Badge>
        <span className="text-muted">
          Placed {formatDay(order.createdAt)}, {formatTime(order.createdAt)}
        </span>
      </div>
      <p>
        <span className="font-bold">{order.customerName}</span>{" "}
        <span className="text-muted">({order.customerEmail})</span>
      </p>

      <table className="w-full text-left">
        <caption className="sr-only">Order lines</caption>
        <thead className="border-b-2 border-ink">
          <tr>
            <th scope="col" className="py-1">
              Product
            </th>
            <th scope="col" className="py-1 text-right">
              Qty
            </th>
            <th scope="col" className="py-1 text-right">
              Price
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((it) => (
            <tr key={it.productName} className="border-b border-ink/15">
              <td className="py-1">{it.productName}</td>
              <td className="py-1 text-right tabular-nums">{it.quantity}</td>
              <td className="py-1 text-right tabular-nums">
                {formatMoney(it.unitPrice * it.quantity, order.currency)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2} className="pt-2 text-right">
              Total
            </th>
            <td className="pt-2 text-right font-extrabold tabular-nums">
              {formatMoney(order.total, order.currency)}
            </td>
          </tr>
        </tfoot>
      </table>

      <ol className="flex flex-col gap-1 text-muted">
        <li>
          Placed: {formatDay(order.createdAt)}, {formatTime(order.createdAt)}
        </li>
        {order.paidAt && (
          <li>
            Paid: {formatDay(order.paidAt)}, {formatTime(order.paidAt)}
          </li>
        )}
        {order.shippedAt && (
          <li>
            Shipped: {formatDay(order.shippedAt)}, {formatTime(order.shippedAt)}
          </li>
        )}
      </ol>

      <div className="flex flex-wrap gap-2">
        {next.includes("paid") && (
          <Button disabled={busy} onClick={() => run(() => advanceOrder(order.id, "paid"))}>
            Mark paid
          </Button>
        )}
        {next.includes("shipped") && (
          <Button disabled={busy} onClick={() => run(() => advanceOrder(order.id, "shipped"))}>
            Mark shipped
          </Button>
        )}
        {next.includes("cancelled") && (
          <Button variant="ghost" disabled={busy} onClick={() => run(() => cancelOrder(order.id))}>
            Cancel order
          </Button>
        )}
        <Button
          variant="danger"
          disabled={busy}
          onClick={() =>
            confirmDelete ? run(() => deleteOrder(order.id)) : setConfirmDelete(true)
          }
        >
          {confirmDelete ? "Yes, delete it" : "Delete"}
        </Button>
      </div>
      {next.length === 0 && (
        <p className="text-muted">
          {order.status === "shipped" ? "Shipped is final." : "Cancelled orders can't be reopened."}{" "}
          Deleting is still allowed in this demo.
        </p>
      )}
    </div>
  );
}
