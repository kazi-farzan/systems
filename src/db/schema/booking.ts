/**
 * The Booking demo's tables, inside their own Postgres schema called "booking"
 * (a schema is a folder of tables; each demo gets one, all in one database).
 *
 * The double-booking rule is NOT here: Drizzle can't describe an exclusion
 * constraint yet, so it lives in a hand-written migration (see drizzle/).
 */
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  pgSchema,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// Relative path (not "@/..."): drizzle-kit loads this file outside Next.js.
import { LIMITS, type BookingStatus, type Currency } from "../../lib/demo/booking/constants";

export { BOOKING_STATUSES, CURRENCIES, LIMITS } from "../../lib/demo/booking/constants";
export type { BookingStatus, Currency } from "../../lib/demo/booking/constants";

export const bookingSchema = pgSchema("booking");

export const services = bookingSchema.table(
  "services",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: varchar({ length: LIMITS.name }).notNull(),
    durationMinutes: integer().notNull(),
    /** Smallest currency unit: paise or cents. ₹499.00 is stored as 49900. */
    price: bigint({ mode: "number" }).notNull(),
    currency: varchar({ length: 3 }).$type<Currency>().notNull().default("INR"),
  },
  (t) => [
    check("services_duration_check", sql`${t.durationMinutes} between 5 and 480`),
    check("services_price_check", sql`${t.price} >= 0`),
    check("services_currency_check", sql`${t.currency} in ('INR', 'USD')`),
  ],
);

export const staff = bookingSchema.table("staff", {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: LIMITS.name }).notNull(),
  email: varchar({ length: LIMITS.email }).unique(),
  role: varchar({ length: LIMITS.role }),
});

export const customers = bookingSchema.table("customers", {
  id: uuid().primaryKey().defaultRandom(),
  name: varchar({ length: LIMITS.name }).notNull(),
  email: varchar({ length: LIMITS.email }),
  phone: varchar({ length: LIMITS.phone }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const bookings = bookingSchema.table(
  "bookings",
  {
    id: uuid().primaryKey().defaultRandom(),
    serviceId: uuid()
      .notNull()
      .references(() => services.id),
    staffId: uuid()
      .notNull()
      .references(() => staff.id),
    customerId: uuid()
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    status: varchar({ length: 10 }).$type<BookingStatus>().notNull().default("booked"),
    notes: varchar({ length: LIMITS.notes }),
    reminderSentAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("bookings_time_check", sql`${t.endsAt} > ${t.startsAt}`),
    check("bookings_status_check", sql`${t.status} in ('booked', 'cancelled', 'completed')`),
    // The calendar asks "what's on this week?" constantly: index the start time.
    index("bookings_starts_at_idx").on(t.startsAt),
    // Postgres doesn't index foreign keys by itself (staff_id is covered by the
    // double-booking constraint's index, added in the hand-written migration).
    index("bookings_service_id_idx").on(t.serviceId),
    index("bookings_customer_id_idx").on(t.customerId),
  ],
);
