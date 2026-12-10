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
import { createAccount, deleteAccount, updateAccount } from "@/lib/demo/saas/actions";
import {
  COUNTRIES,
  PLAN_PRICES,
  PLANS,
  SAAS_LIMITS,
  SUB_STATUSES,
} from "@/lib/demo/saas/constants";
import type { AccountDetail } from "@/lib/demo/saas/queries";
import { formatDay } from "@/lib/demo/time";

export const SUB_BADGE = {
  trialing: "yellow",
  active: "teal",
  past_due: "pink",
  canceled: "white",
} as const;

const label = (s: string) => s[0].toUpperCase() + s.slice(1).replace("_", " ");

export function AccountDialogs({
  focus,
  closeHref,
}: {
  focus: AccountDetail | null;
  closeHref: string;
}) {
  const router = useRouter();
  const [creating, setCreating] = useState(0);
  const [showFocus, setShowFocus] = useState(focus !== null);

  function closeFocus() {
    setShowFocus(false);
    router.replace(closeHref, { scroll: false });
  }

  return (
    <>
      <div>
        <Button onClick={() => setCreating((n) => n + 1)}>+ New signup</Button>
      </div>
      <Dialog open={creating > 0} onClose={() => setCreating(0)} title="New signup">
        {creating > 0 && <CreateForm key={creating} onDone={() => setCreating(0)} />}
      </Dialog>
      {focus && (
        <Dialog open={showFocus} onClose={closeFocus} title={focus.name}>
          <EditForm account={focus} onDone={closeFocus} />
        </Dialog>
      )}
    </>
  );
}

function CreateForm({ onDone }: { onDone: () => void }) {
  const { state, pending, onSubmit, err } = useDemoForm(createAccount, onDone);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Input
        label="Company name"
        name="name"
        maxLength={SAAS_LIMITS.name}
        error={err("name")}
        required
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select label="Country" name="country" defaultValue="IN" error={err("country")}>
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select label="Plan" name="plan" defaultValue="pro" error={err("plan")}>
          {PLANS.map((p) => (
            <option key={p} value={p}>
              {label(p)} · {formatMoney(PLAN_PRICES[p].INR, "INR")} /{" "}
              {formatMoney(PLAN_PRICES[p].USD, "USD")} a month
            </option>
          ))}
        </Select>
      </div>
      <fieldset className="flex flex-col gap-4 border-2 border-ink p-3">
        <legend className="px-1 font-bold">First user (the owner)</legend>
        <Input
          label="Name"
          name="ownerName"
          maxLength={SAAS_LIMITS.name}
          error={err("ownerName")}
          required
        />
        <Input
          label="Email"
          name="ownerEmail"
          type="email"
          maxLength={SAAS_LIMITS.email}
          error={err("ownerEmail")}
          required
        />
      </fieldset>
      <p className="text-muted">
        India pays in INR, everyone else in USD. Paid plans start as a trial, which doesn&apos;t
        count towards MRR until it turns active.
      </p>
      <FormMessage state={state} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Signing up…" : "Sign up"}
        </Button>
      </div>
    </form>
  );
}

function EditForm({ account, onDone }: { account: AccountDetail; onDone: () => void }) {
  const { state, pending, onSubmit, err } = useDemoForm(updateAccount, onDone);
  const { busy, run } = useQuickAction(onDone);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const country = COUNTRIES.find((c) => c.code === account.country)?.name ?? account.country;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-muted">
        {country} · signed up {formatDay(account.createdAt)} · {account.users.length}{" "}
        {account.users.length === 1 ? "user" : "users"}
      </p>

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="id" value={account.id} />
        <Input
          label="Company name"
          name="name"
          defaultValue={account.name}
          maxLength={SAAS_LIMITS.name}
          error={err("name")}
          required
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Plan"
            name="plan"
            defaultValue={account.current?.plan ?? "pro"}
            error={err("plan")}
          >
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {label(p)}
              </option>
            ))}
          </Select>
          <Select
            label="Subscription status"
            name="status"
            defaultValue={account.current?.status ?? "canceled"}
            error={err("status")}
          >
            {SUB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ))}
          </Select>
        </div>
        <FormMessage state={state} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending || busy}>
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={pending || busy}
            onClick={() =>
              confirmDelete ? run(() => deleteAccount(account.id)) : setConfirmDelete(true)
            }
          >
            {confirmDelete ? "Yes, delete everything" : "Delete account"}
          </Button>
        </div>
      </form>

      <section aria-labelledby="sub-history" className="flex flex-col gap-2">
        <h3 id="sub-history" className="font-extrabold">
          Subscription history
        </h3>
        <p className="text-muted">
          Changing plan ends the current row and adds a new one, so old revenue is never rewritten.
        </p>
        <ul className="flex flex-col gap-1">
          {account.subscriptions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center gap-2 border-t-2 border-ink/15 pt-1"
            >
              <Badge color={SUB_BADGE[s.status]}>{label(s.status)}</Badge>
              <span className="font-bold">{label(s.plan)}</span>
              <span className="tabular-nums">{formatMoney(s.mrr, s.currency)}/mo</span>
              <span className="text-muted">
                from {formatDay(s.startedAt)}
                {s.canceledAt && ` to ${formatDay(s.canceledAt)}`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="people" className="flex flex-col gap-2">
        <h3 id="people" className="font-extrabold">
          People
        </h3>
        <ul className="flex flex-col gap-1">
          {account.users.map((u) => (
            <li key={u.id}>
              {u.name}{" "}
              <span className="text-muted">
                ({u.role}, {u.email})
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
