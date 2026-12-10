import { createdAt, currency, idField, ref } from "../entities";
import type { Preset } from "./types";

const PLANS = ["free", "pro", "team"];

export const saas: Preset = {
  id: "saas",
  name: "SaaS analytics dashboard",
  tagline: "Accounts, users, event tracking, subscriptions and daily metrics",
  demo: { href: "/demo/saas", label: "SaaS demo" },
  needs: [
    "relational-reports",
    "payments",
    "user-accounts",
    "background-jobs",
    "international-customers",
  ],
  blocks: [
    { key: "fe", category: "frontend", optionId: "nextjs" },
    { key: "api", category: "backend", optionId: "nextjs-api" },
    { key: "db", category: "database", optionId: "neon" },
    { key: "auth", category: "auth", optionId: "clerk" },
    { key: "pay", category: "payments", optionId: "stripe" },
    { key: "queue", category: "cache", optionId: "upstash-redis" },
    { key: "analytics", category: "analytics", optionId: "posthog" },
    { key: "host", category: "hosting", optionId: "vercel" },
  ],
  connections: [
    ["fe", "auth"],
    ["fe", "api"],
    ["fe", "analytics"],
    ["fe", "host"],
    ["api", "db"],
    ["api", "pay"],
    ["api", "queue"],
  ],
  entities: [
    {
      name: "accounts",
      description: "A customer company (one subscription, many users)",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "plan", type: "enum", values: PLANS, required: true, default: "free" },
        createdAt,
      ],
    },
    {
      name: "users",
      description: "People who log in, each belonging to an account",
      fields: [
        idField,
        ref("account_id", "accounts"),
        { name: "email", type: "email", required: true, unique: true },
        { name: "name", type: "text" },
        {
          name: "role",
          type: "enum",
          values: ["owner", "admin", "member"],
          required: true,
          default: "member",
        },
        { name: "last_active_at", type: "timestamp" },
        createdAt,
      ],
    },
    {
      name: "events",
      description: "Something a user did (signed in, created a report...)",
      fields: [
        idField,
        ref("account_id", "accounts"),
        ref("user_id", "users", false),
        { name: "name", type: "text", required: true },
        { name: "properties", type: "json" },
        { name: "occurred_at", type: "timestamp", required: true, default: "now" },
      ],
    },
    {
      name: "subscriptions",
      description: "What each account pays for",
      fields: [
        idField,
        ref("account_id", "accounts"),
        { name: "plan", type: "enum", values: PLANS, required: true },
        {
          name: "status",
          type: "enum",
          values: ["trialing", "active", "past_due", "canceled"],
          required: true,
        },
        { name: "mrr", type: "money", required: true, default: 0 },
        currency,
        { name: "started_at", type: "timestamp", required: true },
        { name: "canceled_at", type: "timestamp" },
      ],
    },
    {
      name: "daily_metrics",
      description: "One row per day, pre-computed by a background job for fast charts",
      fields: [
        idField,
        { name: "date", type: "date", required: true, unique: true },
        { name: "signups", type: "int", required: true, default: 0 },
        { name: "active_users", type: "int", required: true, default: 0 },
        { name: "mrr", type: "money", required: true, default: 0 },
      ],
    },
  ],
};
