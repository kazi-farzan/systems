"use client";

import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { LIMITS, type BookingStatus } from "@/lib/demo/booking/constants";
import {
  createBooking,
  deleteBooking,
  setBookingStatus,
  updateBooking,
} from "@/lib/demo/booking/actions";
import type { BookingOptions, BookingRow } from "@/lib/demo/booking/queries";
import type { ActionResult } from "@/lib/demo/guard";
import { formatMoney } from "@/lib/demo/money";
import { SLOT_STARTS, dayKey, minutesLabel, studioParts, type DayKey } from "@/lib/demo/time";

export type FormDefaults = { day: DayKey; time: number; staffId?: string };

type Props = {
  options: BookingOptions;
  /** Editing an existing booking, or null to add a new one. */
  booking: BookingRow | null;
  defaults: FormDefaults;
  onDone: () => void;
};

export function BookingForm({ options, booking, defaults, onDone }: Props) {
  const { toast } = useToast();
  const [customerId, setCustomerId] = useState(
    booking?.customerId ?? options.customers[0]?.id ?? "new",
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, startTransition] = useTransition();
  const [, startFormTransition] = useTransition();

  // Wrap the Server Action so a success closes the dialog and shows a toast.
  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const result = await (booking ? updateBooking : createBooking)(prev, formData);
      if (result.ok) {
        toast({ tone: "success", title: result.message });
        onDone();
      }
      return result;
    },
    null,
  );
  const err = (field: string) => state?.fieldErrors?.[field];

  function runQuick(action: () => Promise<ActionResult>) {
    startTransition(async () => {
      const result = await action();
      toast({ tone: result.ok ? "success" : "bad", title: result.message });
      if (result.ok) onDone();
    });
  }

  const startDay = booking ? dayKey(booking.startsAt) : defaults.day;
  const startTime = booking ? studioParts(booking.startsAt).minutes : defaults.time;

  return (
    <form
      // Submitted by hand (not `action=`) because React resets a form after its action
      // runs, which would wipe what the visitor typed when the server finds a mistake.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startFormTransition(() => formAction(data));
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {booking && <input type="hidden" name="id" value={booking.id} />}

      <Select
        label="Service"
        name="serviceId"
        defaultValue={booking?.serviceId ?? options.services[0]?.id}
        error={err("serviceId")}
      >
        {options.services.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} · {s.durationMinutes} min · {formatMoney(s.price, s.currency)}
          </option>
        ))}
      </Select>

      <Select
        label="Staff member"
        name="staffId"
        defaultValue={booking?.staffId ?? defaults.staffId ?? options.staff[0]?.id}
        error={err("staffId")}
      >
        {options.staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.role})
          </option>
        ))}
      </Select>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Date"
          name="day"
          type="date"
          defaultValue={startDay}
          error={err("day")}
          required
        />
        <Select
          label="Start time (studio time, IST)"
          name="time"
          defaultValue={String(SLOT_STARTS.includes(startTime) ? startTime : SLOT_STARTS[0])}
          error={err("time")}
        >
          {SLOT_STARTS.map((m) => (
            <option key={m} value={m}>
              {minutesLabel(m)}
            </option>
          ))}
        </Select>
      </div>

      {booking ? (
        <>
          <p>
            <span className="font-bold">Customer: </span>
            {booking.customerName}
          </p>
          <Select label="Status" name="status" defaultValue={booking.status} error={err("status")}>
            {(["booked", "completed", "cancelled"] satisfies BookingStatus[]).map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </Select>
        </>
      ) : (
        <>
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
                {c.name}
              </option>
            ))}
          </Select>
          {customerId === "new" && (
            <fieldset className="flex flex-col gap-4 border-2 border-ink p-3">
              <legend className="px-1 font-bold">New customer</legend>
              <Input
                label="Name"
                name="newName"
                maxLength={LIMITS.name}
                error={err("newName")}
                required
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Email (optional)"
                  name="newEmail"
                  type="email"
                  maxLength={LIMITS.email}
                  error={err("newEmail")}
                />
                <Input
                  label="Phone (optional)"
                  name="newPhone"
                  type="tel"
                  maxLength={LIMITS.phone}
                  error={err("newPhone")}
                />
              </div>
            </fieldset>
          )}
        </>
      )}

      <Input
        label="Notes (optional)"
        name="notes"
        defaultValue={booking?.notes ?? ""}
        maxLength={LIMITS.notes}
        hint={`Up to ${LIMITS.notes} characters.`}
        error={err("notes")}
      />

      {state && !state.ok && (
        <p role="alert" className="border-2 border-ink bg-pink p-3 font-bold">
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || busy}>
          {pending ? "Saving…" : booking ? "Save changes" : "Add booking"}
        </Button>
        {booking && booking.status !== "cancelled" && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending || busy}
            onClick={() => runQuick(() => setBookingStatus(booking.id, "cancelled"))}
          >
            Cancel booking
          </Button>
        )}
        {booking && booking.status === "cancelled" && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending || busy}
            onClick={() => runQuick(() => setBookingStatus(booking.id, "booked"))}
          >
            Restore booking
          </Button>
        )}
        {booking && (
          <Button
            type="button"
            variant="danger"
            disabled={pending || busy}
            onClick={() =>
              confirmDelete ? runQuick(() => deleteBooking(booking.id)) : setConfirmDelete(true)
            }
          >
            {confirmDelete ? "Yes, delete it" : "Delete"}
          </Button>
        )}
      </div>
    </form>
  );
}
