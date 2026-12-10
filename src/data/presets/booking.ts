import { createdAt, currency, idField, ref } from "../entities";
import type { Preset } from "./types";

export const booking: Preset = {
  id: "booking",
  name: "Booking / appointments",
  tagline: "A clinic or salon: services, staff schedules, bookings and reminders",
  demo: { href: "/demo/booking", label: "Booking demo" },
  needs: ["relational-reports", "user-accounts", "email", "payments", "india-customers"],
  blocks: [
    { key: "fe", category: "frontend", optionId: "nextjs" },
    { key: "api", category: "backend", optionId: "nextjs-api" },
    { key: "db", category: "database", optionId: "neon" },
    { key: "auth", category: "auth", optionId: "clerk" },
    { key: "pay", category: "payments", optionId: "razorpay" },
    { key: "mail", category: "email", optionId: "resend" },
    { key: "host", category: "hosting", optionId: "vercel" },
  ],
  connections: [
    ["fe", "auth"],
    ["fe", "api"],
    ["fe", "host"],
    ["api", "db"],
    ["api", "pay"],
    ["api", "mail"],
  ],
  entities: [
    {
      name: "services",
      description: "What can be booked, and how long it takes",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "duration_minutes", type: "int", required: true },
        { name: "price", type: "money", required: true },
        currency,
      ],
    },
    {
      name: "staff",
      description: "People whose time gets booked",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "email", type: "email", unique: true },
        { name: "role", type: "text" },
      ],
    },
    {
      name: "customers",
      description: "People who book",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "email", type: "email" },
        { name: "phone", type: "text" },
        createdAt,
      ],
    },
    {
      name: "bookings",
      description: "One appointment. The same staff member can't be booked twice at once.",
      fields: [
        idField,
        ref("service_id", "services"),
        ref("staff_id", "staff"),
        ref("customer_id", "customers"),
        { name: "starts_at", type: "timestamp", required: true },
        { name: "ends_at", type: "timestamp", required: true },
        {
          name: "status",
          type: "enum",
          values: ["booked", "cancelled", "completed"],
          required: true,
          default: "booked",
        },
        { name: "reminder_sent_at", type: "timestamp" },
        createdAt,
      ],
      uniqueTogether: [["staff_id", "starts_at"]],
    },
  ],
};
