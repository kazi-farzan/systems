import { createdAt, currency, idField, ref } from "../entities";
import type { Preset } from "./types";

export const crm: Preset = {
  id: "crm",
  name: "Agency CRM",
  tagline: "A marketing agency's clients, contacts, lead pipeline and campaigns",
  demo: { href: "/demo/crm", label: "CRM demo" },
  needs: ["relational-reports", "user-accounts", "email", "file-uploads"],
  blocks: [
    { key: "fe", category: "frontend", optionId: "nextjs" },
    { key: "api", category: "backend", optionId: "nextjs-api" },
    { key: "db", category: "database", optionId: "neon" },
    { key: "auth", category: "auth", optionId: "clerk" },
    { key: "mail", category: "email", optionId: "resend" },
    { key: "files", category: "storage", optionId: "r2" },
    { key: "host", category: "hosting", optionId: "vercel" },
  ],
  connections: [
    ["fe", "auth"],
    ["fe", "api"],
    ["fe", "host"],
    ["api", "db"],
    ["api", "mail"],
    ["api", "files"],
  ],
  entities: [
    {
      name: "clients",
      description: "Companies the agency works for",
      fields: [
        idField,
        { name: "name", type: "text", required: true },
        { name: "industry", type: "text" },
        createdAt,
      ],
    },
    {
      name: "contacts",
      description: "People at each client",
      fields: [
        idField,
        ref("client_id", "clients"),
        { name: "name", type: "text", required: true },
        { name: "email", type: "email" },
        { name: "phone", type: "text" },
      ],
    },
    {
      name: "leads",
      description: "Potential deals, moved through pipeline stages",
      fields: [
        idField,
        ref("client_id", "clients", false),
        { name: "title", type: "text", required: true },
        {
          name: "stage",
          type: "enum",
          values: ["new", "contacted", "proposal", "won", "lost"],
          required: true,
          default: "new",
        },
        { name: "value", type: "money" },
        currency,
        { name: "owner", type: "text" },
        createdAt,
      ],
    },
    {
      name: "campaigns",
      description: "Marketing campaigns run for a client",
      fields: [
        idField,
        ref("client_id", "clients"),
        { name: "name", type: "text", required: true },
        {
          name: "channel",
          type: "enum",
          values: ["email", "social", "search", "display"],
          required: true,
        },
        { name: "budget", type: "money" },
        currency,
        { name: "starts_on", type: "date" },
        { name: "ends_on", type: "date" },
      ],
    },
    {
      name: "campaign_metrics",
      description: "Daily results per campaign",
      fields: [
        idField,
        ref("campaign_id", "campaigns"),
        { name: "date", type: "date", required: true },
        { name: "impressions", type: "int", required: true, default: 0 },
        { name: "clicks", type: "int", required: true, default: 0 },
        { name: "conversions", type: "int", required: true, default: 0 },
        { name: "spend", type: "money", required: true, default: 0 },
      ],
      uniqueTogether: [["campaign_id", "date"]],
    },
  ],
};
