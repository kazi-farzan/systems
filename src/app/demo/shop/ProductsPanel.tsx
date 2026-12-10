"use client";

import { useState } from "react";
import { FormMessage } from "@/components/demo/FormMessage";
import { useDemoForm, useQuickAction } from "@/components/demo/useDemoForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input, Select } from "@/components/ui/Input";
import { formatMoney } from "@/lib/demo/money";
import { deleteProduct, restockProduct, saveProduct } from "@/lib/demo/shop/actions";
import { LOW_STOCK, SHOP_CURRENCIES, SHOP_LIMITS } from "@/lib/demo/shop/constants";
import type { ShopProduct } from "@/lib/demo/shop/queries";

/** The low-stock alert, with a one-click restock for each product. */
export function LowStockAlert({ items }: { items: { id: string; name: string; stock: number }[] }) {
  const { busy, run } = useQuickAction();
  if (items.length === 0) {
    return (
      <Card shadow="teal" className="flex flex-col gap-1">
        <CardTitle level={3}>Stock levels</CardTitle>
        <p>Everything has more than {LOW_STOCK} in stock.</p>
      </Card>
    );
  }
  return (
    <Card shadow="pink" as="section" aria-labelledby="low-stock-title">
      <CardTitle id="low-stock-title" level={3}>
        <span aria-hidden="true">⚠ </span>Low stock: {items.length}{" "}
        {items.length === 1 ? "product" : "products"}
      </CardTitle>
      <p className="mb-3 text-muted">
        {LOW_STOCK} or fewer left. Orders for more than that will be refused.
      </p>
      <ul className="flex flex-col gap-2">
        {items.map((p) => (
          <li
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/15 pt-2"
          >
            <span>
              <span className="font-bold">{p.name}</span>{" "}
              <Badge color={p.stock === 0 ? "pink" : "yellow"}>
                {p.stock === 0 ? "out of stock" : `${p.stock} left`}
              </Badge>
            </span>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => run(() => restockProduct(p.id))}
            >
              Restock +20<span className="sr-only"> {p.name}</span>
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

type Editing = { product: ShopProduct | null; key: number };

/** Every product, with add / edit / delete. */
export function ProductsPanel({ products }: { products: ShopProduct[] }) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const open = (product: ShopProduct | null) =>
    setEditing((prev) => ({ product, key: (prev?.key ?? 0) + 1 }));
  const close = () => setEditing(null);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => open(null)}>+ Add product</Button>
      </div>
      <div className="relative max-h-120 overflow-auto border-3 border-ink bg-surface">
        <table className="w-full min-w-150 text-left">
          <caption className="sr-only">All products</caption>
          <thead className="sticky top-0 border-b-3 border-ink bg-paper">
            <tr>
              <th scope="col" className="px-3 py-2">
                Product
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                Price
              </th>
              <th scope="col" className="px-3 py-2 text-right">
                In stock
              </th>
              <th scope="col" className="px-3 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-t-2 border-ink/15">
                <td className="px-3 py-2">
                  <span className="font-bold">{p.name}</span>
                  {p.description && <span className="block text-muted">{p.description}</span>}
                </td>
                <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                  {formatMoney(p.price, p.currency)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {p.stock <= LOW_STOCK ? (
                    <Badge color={p.stock === 0 ? "pink" : "yellow"}>{p.stock}</Badge>
                  ) : (
                    p.stock
                  )}
                </td>
                <td className="px-3 py-2 text-right">
                  <Button size="sm" variant="secondary" onClick={() => open(p)}>
                    Edit<span className="sr-only"> {p.name}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog
        open={editing !== null}
        onClose={close}
        title={editing?.product ? "Edit product" : "Add product"}
      >
        {editing && <ProductForm key={editing.key} product={editing.product} onDone={close} />}
      </Dialog>
    </div>
  );
}

function ProductForm({ product, onDone }: { product: ShopProduct | null; onDone: () => void }) {
  const { state, pending, onSubmit, err } = useDemoForm(saveProduct, onDone);
  const { busy, run } = useQuickAction(onDone);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {product && <input type="hidden" name="id" value={product.id} />}
      <Input
        label="Name"
        name="name"
        defaultValue={product?.name}
        maxLength={SHOP_LIMITS.name}
        error={err("name")}
        required
      />
      <Input
        label="Description (optional)"
        name="description"
        defaultValue={product?.description ?? ""}
        maxLength={SHOP_LIMITS.description}
        error={err("description")}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="Price"
          name="price"
          inputMode="decimal"
          defaultValue={product ? String(product.price / 100) : ""}
          hint="e.g. 1499 or 1499.50"
          error={err("price")}
          required
        />
        <Select
          label="Currency"
          name="currency"
          defaultValue={product?.currency ?? "INR"}
          error={err("currency")}
        >
          {SHOP_CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input
          label="In stock"
          name="stock"
          type="number"
          min={0}
          max={SHOP_LIMITS.stock}
          defaultValue={product?.stock ?? 10}
          error={err("stock")}
          required
        />
      </div>
      <FormMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || busy}>
          {pending ? "Saving…" : product ? "Save changes" : "Add product"}
        </Button>
        {product && (
          <Button
            type="button"
            variant="danger"
            disabled={pending || busy}
            onClick={() =>
              confirmDelete ? run(() => deleteProduct(product.id)) : setConfirmDelete(true)
            }
          >
            {confirmDelete ? "Yes, delete it" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  );
}
