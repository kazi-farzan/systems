/**
 * CRM demo constants shared by the database schema (server) and the board (browser).
 * The business: "Brightline", a small marketing agency with clients in India and abroad.
 */

export const STAGES = ["new", "contacted", "proposal", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
};

export const CHANNELS = ["email", "social", "search", "display"] as const;
export type Channel = (typeof CHANNELS)[number];

export const CRM_CURRENCIES = ["INR", "USD"] as const;
export type CrmCurrency = (typeof CRM_CURRENCIES)[number];

/** The agency's team: who a lead can belong to. */
export const OWNERS = ["Priya Nair", "Arjun Rao", "Emma Clarke", "Diego Alvarez"] as const;

export const CRM_LIMITS = { name: 80, title: 100, industry: 60, owner: 60 } as const;
