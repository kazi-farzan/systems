/**
 * Everything the Booking dashboard READS. Runs only on the server (Server Components),
 * so the database is never reachable from the browser.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEMO_TAG } from "@/lib/demo/cache";
import { and, asc, count, desc, eq, gte, ilike, lt, ne, or, sql, sum, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import {
  bookings,
  customers,
  services,
  staff,
  type BookingStatus,
  type Currency,
} from "@/db/schema";
import type { TableQuery as BaseTableQuery } from "@/lib/demo/params";
import { addDays, atStudioTime, dayKey, weekStart, type DayKey } from "@/lib/demo/time";

export type BookingOptions = Awaited<ReturnType<typeof getBookingOptions>>;

/** Dropdown choices for the forms. */
export async function getBookingOptions() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.booking);
  const db = getDb();
  const [serviceRows, staffRows, customerRows] = await Promise.all([
    db
      .select({
        id: services.id,
        name: services.name,
        durationMinutes: services.durationMinutes,
        price: services.price,
        currency: services.currency,
      })
      .from(services)
      .orderBy(asc(services.name)),
    db
      .select({ id: staff.id, name: staff.name, role: staff.role })
      .from(staff)
      .orderBy(asc(staff.name)),
    db
      .select({ id: customers.id, name: customers.name })
      .from(customers)
      .orderBy(asc(customers.name)),
  ]);
  return { services: serviceRows, staff: staffRows, customers: customerRows };
}

/** The columns every booking listing needs (joined with names). */
const bookingFields = {
  id: bookings.id,
  startsAt: bookings.startsAt,
  endsAt: bookings.endsAt,
  status: bookings.status,
  notes: bookings.notes,
  serviceId: bookings.serviceId,
  staffId: bookings.staffId,
  customerId: bookings.customerId,
  serviceName: services.name,
  staffName: staff.name,
  customerName: customers.name,
  price: services.price,
  currency: services.currency,
};

function withNames() {
  return getDb()
    .select(bookingFields)
    .from(bookings)
    .innerJoin(services, eq(bookings.serviceId, services.id))
    .innerJoin(staff, eq(bookings.staffId, staff.id))
    .innerJoin(customers, eq(bookings.customerId, customers.id));
}

export type BookingRow = Awaited<ReturnType<typeof getWeekBookings>>[number];

/** Bookings that start in the 7 days from `monday` (studio time). */
export async function getWeekBookings(monday: DayKey) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.booking);
  const from = atStudioTime(monday, 0);
  const to = atStudioTime(addDays(monday, 7), 0);
  return withNames()
    .where(and(gte(bookings.startsAt, from), lt(bookings.startsAt, to)))
    .orderBy(asc(bookings.startsAt));
}

export async function getBookingById(id: string) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.booking);
  const [row] = await withNames().where(eq(bookings.id, id)).limit(1);
  return row;
}

/** The numbers and chart data at the top of the dashboard. */
export async function getBookingStats() {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.booking);
  const now = new Date(); // inside the cache: "now" is when this entry was filled
  const db = getDb();
  const monday = weekStart(dayKey(now));
  const weekFrom = atStudioTime(monday, 0);
  const weekTo = atStudioTime(addDays(monday, 7), 0);
  const thisWeek = and(gte(bookings.startsAt, weekFrom), lt(bookings.startsAt, weekTo));
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60_000);

  // Bucket each booking by its studio-time day (Postgres converts the time zone).
  const studioDay = sql<string>`to_char(${bookings.startsAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;

  const [perDayRows, perStaffRows, revenueRows, [cancelRow]] = await Promise.all([
    db
      .select({ day: studioDay, status: bookings.status, n: count() })
      .from(bookings)
      .where(thisWeek)
      .groupBy(studioDay, bookings.status),
    db
      .select({ name: staff.name, n: count() })
      .from(bookings)
      .innerJoin(staff, eq(bookings.staffId, staff.id))
      .where(and(thisWeek, ne(bookings.status, "cancelled")))
      .groupBy(staff.name)
      .orderBy(desc(count()), asc(staff.name)),
    db
      .select({ currency: services.currency, total: sum(services.price).mapWith(Number) })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .where(and(thisWeek, ne(bookings.status, "cancelled")))
      .groupBy(services.currency),
    db
      .select({
        total: count(),
        cancelled: count(sql`case when ${bookings.status} = 'cancelled' then 1 end`),
      })
      .from(bookings)
      .where(and(gte(bookings.startsAt, monthAgo), lt(bookings.startsAt, now))),
  ]);

  // Mon..Sat (the studio is closed on Sundays).
  const perDay = Array.from({ length: 6 }, (_, i) => {
    const day = addDays(monday, i);
    const pick = (s: BookingStatus) =>
      perDayRows.find((r) => r.day === day && r.status === s)?.n ?? 0;
    return {
      day,
      completed: pick("completed"),
      booked: pick("booked"),
      cancelled: pick("cancelled"),
    };
  });

  return {
    weekStart: monday,
    bookingsThisWeek: perDay.reduce((n, d) => n + d.completed + d.booked, 0),
    busiest: perStaffRows[0] ?? null,
    perStaff: perStaffRows,
    perDay,
    revenue: revenueRows as { currency: Currency; total: number }[],
    cancellationRate: cancelRow.total ? cancelRow.cancelled / cancelRow.total : 0,
    cancellationBase: cancelRow.total,
  };
}

// ── Table: search, sort, pagination ──────────────────────────────────

export const PAGE_SIZE = 10;

const SORTS = {
  when: bookings.startsAt,
  customer: customers.name,
  service: services.name,
  staff: staff.name,
  status: bookings.status,
  price: services.price,
} as const;
export type SortKey = keyof typeof SORTS;
export const SORT_KEYS = Object.keys(SORTS) as SortKey[];

export type TableQuery = BaseTableQuery<SortKey>;

export async function getBookingTable({ q, sort, dir, page }: TableQuery) {
  "use cache";
  cacheLife("demo");
  cacheTag(DEMO_TAG.booking);
  const term = q.trim();
  // ilike = case-insensitive "contains". Drizzle sends `term` as a parameter, never
  // pasted into the SQL text, so a search can't inject SQL.
  const where: SQL | undefined = term
    ? or(
        ilike(customers.name, `%${term}%`),
        ilike(services.name, `%${term}%`),
        ilike(staff.name, `%${term}%`),
        ilike(bookings.status, `%${term}%`),
      )
    : undefined;

  const column = SORTS[sort];
  const order = dir === "asc" ? asc(column) : desc(column);

  const [rows, [{ total }]] = await Promise.all([
    withNames()
      .where(where)
      .orderBy(order, desc(bookings.startsAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    getDb()
      .select({ total: count() })
      .from(bookings)
      .innerJoin(services, eq(bookings.serviceId, services.id))
      .innerJoin(staff, eq(bookings.staffId, staff.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(where),
  ]);
  return { rows, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}
