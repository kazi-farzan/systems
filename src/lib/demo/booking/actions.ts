"use server";
/**
 * Everything the Booking dashboard WRITES, as Server Actions: functions that run on the
 * server but can be called straight from a form. Anyone can POST to them, so each one
 * checks the rate limit and validates its input before touching the database.
 */
import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { BOOKING_STATUSES, LIMITS, bookings, customers, services } from "@/db/schema";
import { seedBooking } from "@/db/seed/booking";
import {
  assertRoomFor,
  GuardError,
  rateLimit,
  toActionError,
  type ActionResult,
} from "@/lib/demo/guard";
import {
  CLOSE_HOUR,
  SLOT_STARTS,
  addDays,
  atStudioTime,
  dayKey,
  minutesLabel,
  parseDayKey,
  weekdayOf,
} from "@/lib/demo/time";

const WRITES_PER_MINUTE = 20;

/**
 * Optional text: an empty box arrives as "", and a field that isn't on the form at all
 * (the new-customer fields when an existing customer is picked) arrives as undefined.
 * Both mean "not given".
 */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters.`)
    .optional()
    .transform((v) => v || null);

const slotFields = {
  serviceId: z.uuid("Choose a service."),
  staffId: z.uuid("Choose a staff member."),
  day: z
    .string()
    .refine((v) => parseDayKey(v) !== null, "Choose a valid date.")
    .refine((v) => weekdayOf(v) !== 0, "The studio is closed on Sundays."),
  time: z.coerce
    .number()
    .refine((v) => SLOT_STARTS.includes(v), "Choose a time between 09:00 and 17:30."),
  notes: optionalText(LIMITS.notes),
};

const createSchema = z
  .object({
    ...slotFields,
    customerId: z.string(), // a customer's id, or "new"
    newName: optionalText(LIMITS.name),
    newEmail: optionalText(LIMITS.email).pipe(z.email("That email doesn't look right.").nullable()),
    newPhone: optionalText(LIMITS.phone),
  })
  .superRefine((v, ctx) => {
    if (v.customerId === "new" && !v.newName) {
      ctx.addIssue({ code: "custom", path: ["newName"], message: "Enter the customer's name." });
    }
    if (v.customerId !== "new" && !z.uuid().safeParse(v.customerId).success) {
      ctx.addIssue({ code: "custom", path: ["customerId"], message: "Choose a customer." });
    }
  });

const updateSchema = z.object({
  ...slotFields,
  id: z.uuid(),
  status: z.enum(BOOKING_STATUSES),
});

/** Zod's problems → { field: "message" } for the form. */
function fieldErrors(error: z.ZodError): ActionResult {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return { ok: false, message: "Please fix the highlighted fields.", fieldErrors: errors };
}

/**
 * Turns day + time + service into exact start/end moments, and checks the rules a
 * form can't: within opening hours, and not too far in the past or future.
 */
async function resolveSlot(input: { serviceId: string; day: string; time: number }) {
  const [service] = await getDb()
    .select({ durationMinutes: services.durationMinutes })
    .from(services)
    .where(eq(services.id, input.serviceId));
  if (!service) throw new GuardError("That service no longer exists. Refresh the page.");

  const end = input.time + service.durationMinutes;
  if (end > CLOSE_HOUR * 60) {
    throw new GuardError(
      `That service takes ${service.durationMinutes} minutes, so it would end after closing (${minutesLabel(CLOSE_HOUR * 60)}).`,
    );
  }
  const today = dayKey(new Date());
  if (input.day < addDays(today, -30) || input.day > addDays(today, 60)) {
    throw new GuardError("Keep demo bookings within 30 days back and 60 days ahead.");
  }
  return { startsAt: atStudioTime(input.day, input.time), endsAt: atStudioTime(input.day, end) };
}

function formObject(formData: FormData) {
  return Object.fromEntries([...formData.entries()].filter(([k]) => !k.startsWith("$")));
}

export async function createBooking(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = createSchema.safeParse(formObject(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  try {
    await rateLimit("booking-write", WRITES_PER_MINUTE, 60);
    await assertRoomFor(bookings, "bookings");
    const { startsAt, endsAt } = await resolveSlot(input);

    let customerId = input.customerId;
    if (customerId === "new") {
      await assertRoomFor(customers, "customers");
      const [created] = await getDb()
        .insert(customers)
        .values({ name: input.newName!, email: input.newEmail, phone: input.newPhone })
        .returning({ id: customers.id });
      customerId = created.id;
    }

    // The database rejects an overlapping booking itself (bookings_no_overlap):
    // no "check first, then insert" race between two visitors.
    await getDb().insert(bookings).values({
      serviceId: input.serviceId,
      staffId: input.staffId,
      customerId,
      startsAt,
      endsAt,
      notes: input.notes,
    });
  } catch (err) {
    return toActionError(err);
  }
  refresh();
  return { ok: true, message: "Booking added." };
}

export async function updateBooking(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = updateSchema.safeParse(formObject(formData));
  if (!parsed.success) return fieldErrors(parsed.error);
  const input = parsed.data;

  try {
    await rateLimit("booking-write", WRITES_PER_MINUTE, 60);
    const { startsAt, endsAt } = await resolveSlot(input);
    const updated = await getDb()
      .update(bookings)
      .set({
        serviceId: input.serviceId,
        staffId: input.staffId,
        startsAt,
        endsAt,
        status: input.status,
        notes: input.notes,
      })
      .where(eq(bookings.id, input.id))
      .returning({ id: bookings.id });
    if (updated.length === 0)
      throw new GuardError("That booking no longer exists. It may have been reset.");
  } catch (err) {
    return toActionError(err);
  }
  refresh();
  return { ok: true, message: "Booking updated." };
}

export async function setBookingStatus(
  id: string,
  status: (typeof BOOKING_STATUSES)[number],
): Promise<ActionResult> {
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(BOOKING_STATUSES) })
    .safeParse({ id, status });
  if (!parsed.success) return { ok: false, message: "That request wasn't valid." };
  try {
    await rateLimit("booking-write", WRITES_PER_MINUTE, 60);
    await getDb().update(bookings).set({ status }).where(eq(bookings.id, id));
  } catch (err) {
    // Un-cancelling can collide with a booking made in the freed-up slot.
    return toActionError(err);
  }
  refresh();
  return { ok: true, message: status === "cancelled" ? "Booking cancelled." : "Booking restored." };
}

export async function deleteBooking(id: string): Promise<ActionResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: "That request wasn't valid." };
  try {
    await rateLimit("booking-write", WRITES_PER_MINUTE, 60);
    await getDb().delete(bookings).where(eq(bookings.id, id));
  } catch (err) {
    return toActionError(err);
  }
  refresh();
  return { ok: true, message: "Booking deleted." };
}

export async function resetBookingDemo(): Promise<ActionResult> {
  try {
    // Resetting is heavier than a normal write: 3 per 10 minutes per visitor.
    await rateLimit("booking-reset", 3, 600);
    await seedBooking(getDb());
  } catch (err) {
    return toActionError(err);
  }
  refresh();
  return { ok: true, message: "Demo data reset: fresh bookings for this week and the next." };
}
