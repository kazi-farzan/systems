/**
 * Fake but realistic data for the Booking demo: a wellness studio in India with
 * some international clients. Dates are built around "now", so the calendar always
 * shows two weeks of history and two weeks ahead, however old the seed is.
 *
 * Seeded randomness: the same day always produces the same data, which makes bugs
 * reproducible ("reset, then look at Tuesday") instead of different every time.
 */
import { fakerEN_GB, fakerEN_IN, fakerEN_US, type Faker } from "@faker-js/faker";
import { sql } from "drizzle-orm";
import type { Db } from "@/db";
import { bookings, customers, services, staff, type BookingStatus } from "@/db/schema";
import {
  CLOSE_HOUR,
  OPEN_HOUR,
  SLOT_MINUTES,
  addDays,
  atStudioTime,
  dayKey,
  weekdayOf,
} from "@/lib/demo/time";

type ServiceRow = typeof services.$inferInsert & { id: string; durationMinutes: number };
type StaffRow = typeof staff.$inferInsert & { id: string };
type CustomerRow = typeof customers.$inferInsert & { id: string };
type BookingRow = typeof bookings.$inferInsert;

const SERVICES: Omit<ServiceRow, "id">[] = [
  { name: "Physiotherapy session", durationMinutes: 60, price: 150000, currency: "INR" },
  { name: "Deep tissue massage", durationMinutes: 60, price: 220000, currency: "INR" },
  { name: "Private yoga class", durationMinutes: 60, price: 120000, currency: "INR" },
  { name: "Nutrition consultation", durationMinutes: 45, price: 100000, currency: "INR" },
  { name: "Quick check-in", durationMinutes: 30, price: 50000, currency: "INR" },
  { name: "Online consult (international)", durationMinutes: 30, price: 4000, currency: "USD" },
];

const STAFF: Omit<StaffRow, "id">[] = [
  { name: "Ananya Iyer", role: "Physiotherapist", email: "ananya@studio.example" },
  { name: "Rohan Mehta", role: "Massage therapist", email: "rohan@studio.example" },
  { name: "Sara Thompson", role: "Yoga instructor", email: "sara@studio.example" },
  { name: "Kabir Singh", role: "Nutritionist", email: "kabir@studio.example" },
  { name: "Mei Lin", role: "Physiotherapist", email: "mei@studio.example" },
];

const DAY_MS = 24 * 60 * 60_000;

function fakeCustomer(f: Faker, indian: boolean, now: Date): CustomerRow {
  const first = f.person.firstName();
  const last = f.person.lastName();
  return {
    id: crypto.randomUUID(),
    name: `${first} ${last}`,
    // example.com is reserved for examples: these addresses can never reach a real inbox.
    email: f.internet
      .email({ firstName: first, lastName: last, provider: "example.com" })
      .toLowerCase(),
    phone: indian
      ? `+91 ${f.helpers.arrayElement(["6", "7", "8", "9"])}${f.string.numeric(4)} ${f.string.numeric(5)}`
      : f.phone.number({ style: "international" }),
    createdAt: new Date(now.getTime() - f.number.int({ min: 20, max: 90 }) * DAY_MS),
  };
}

export type BookingSeed = {
  services: ServiceRow[];
  staff: StaffRow[];
  customers: CustomerRow[];
  bookings: BookingRow[];
};

/** Build the rows in memory (no database needed, so it's easy to test). */
export function buildBookingSeed(now = new Date()): BookingSeed {
  const today = dayKey(now);
  // Same day → same seed → same data.
  const seed = Number(today.replaceAll("-", ""));
  for (const f of [fakerEN_IN, fakerEN_US, fakerEN_GB]) f.seed(seed);
  const rand = fakerEN_IN;

  const serviceRows = SERVICES.map((s) => ({ ...s, id: crypto.randomUUID() }));
  const staffRows = STAFF.map((s) => ({ ...s, id: crypto.randomUUID() }));
  const customerRows = [
    ...Array.from({ length: 45 }, () => fakeCustomer(fakerEN_IN, true, now)),
    ...Array.from({ length: 8 }, () => fakeCustomer(fakerEN_US, false, now)),
    ...Array.from({ length: 7 }, () => fakeCustomer(fakerEN_GB, false, now)),
  ];
  const localServices = serviceRows.filter((s) => s.currency === "INR");
  const onlineService = serviceRows.find((s) => s.currency === "USD")!;
  const international = customerRows.slice(45);

  const bookingRows: BookingRow[] = [];
  for (let offset = -14; offset <= 14; offset++) {
    const day = addDays(today, offset);
    if (weekdayOf(day) === 0) continue; // closed on Sundays

    for (const member of staffRows) {
      let cursor = OPEN_HOUR * 60 + rand.number.int({ min: 0, max: 3 }) * SLOT_MINUTES;
      const howMany = rand.number.int({ min: 1, max: 3 });
      for (let i = 0; i < howMany; i++) {
        // About 1 in 8 bookings is an online consult with an international client.
        const online = rand.number.int({ min: 1, max: 8 }) === 1;
        const service = online ? onlineService : rand.helpers.arrayElement(localServices);
        const customer = online
          ? rand.helpers.arrayElement(international)
          : rand.helpers.arrayElement(customerRows.slice(0, 45));
        const end = cursor + service.durationMinutes;
        if (end > CLOSE_HOUR * 60) break;

        const startsAt = atStudioTime(day, cursor);
        const endsAt = atStudioTime(day, end);
        const past = endsAt < now;
        const cancelled = rand.number.int({ min: 1, max: 100 }) <= (past ? 12 : 7);
        const status: BookingStatus = cancelled ? "cancelled" : past ? "completed" : "booked";
        const createdAt = new Date(
          Math.min(
            now.getTime(),
            startsAt.getTime() - rand.number.int({ min: 1, max: 12 }) * DAY_MS,
          ),
        );

        bookingRows.push({
          id: crypto.randomUUID(),
          serviceId: service.id,
          staffId: member.id,
          customerId: customer.id,
          startsAt,
          endsAt,
          status,
          createdAt,
          reminderSentAt: past && !cancelled ? new Date(startsAt.getTime() - DAY_MS) : null,
        });

        // Next booking starts on a slot boundary, after an optional gap.
        const rounded = Math.ceil(end / SLOT_MINUTES) * SLOT_MINUTES;
        cursor = rounded + rand.number.int({ min: 0, max: 4 }) * SLOT_MINUTES;
      }
    }
  }

  return {
    services: serviceRows,
    staff: staffRows,
    customers: customerRows,
    bookings: bookingRows,
  };
}

/**
 * Wipe the booking schema and fill it again, as ONE transaction: visitors see either
 * the old data or the new data, never a half-empty calendar.
 */
export async function seedBooking(db: Db, now = new Date()) {
  const data = buildBookingSeed(now);
  await db.batch([
    db.execute(
      sql`truncate table booking.bookings, booking.customers, booking.staff, booking.services`,
    ),
    db.insert(services).values(data.services),
    db.insert(staff).values(data.staff),
    db.insert(customers).values(data.customers),
    db.insert(bookings).values(data.bookings),
  ]);
  return {
    services: data.services.length,
    staff: data.staff.length,
    customers: data.customers.length,
    bookings: data.bookings.length,
  };
}
