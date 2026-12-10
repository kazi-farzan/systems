/**
 * Booking demo constants shared by the database schema (server) and the forms (browser).
 * Kept in a plain file so the browser doesn't download the database library just for these.
 */

export const BOOKING_STATUSES = ["booked", "cancelled", "completed"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const CURRENCIES = ["INR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Text limits, used by the database columns AND the form validation, so they always agree. */
export const LIMITS = {
  name: 80,
  email: 254,
  phone: 30,
  role: 60,
  notes: 280,
} as const;
