/**
 * SaaS demo constants shared by the database schema (server) and the forms (browser).
 * The product: "Tasklane", a team task tracker sold monthly in INR (India) and USD.
 */

export const PLANS = ["free", "pro", "team"] as const;
export type Plan = (typeof PLANS)[number];

export const SUB_STATUSES = ["trialing", "active", "past_due", "canceled"] as const;
export type SubStatus = (typeof SUB_STATUSES)[number];

export const ROLES = ["owner", "admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const SAAS_CURRENCIES = ["INR", "USD"] as const;
export type SaasCurrency = (typeof SAAS_CURRENCIES)[number];

/** Monthly price per plan, in paise/cents. Indian accounts pay in INR, the rest in USD. */
export const PLAN_PRICES: Record<Plan, Record<SaasCurrency, number>> = {
  free: { INR: 0, USD: 0 },
  pro: { INR: 99_900, USD: 1_900 },
  team: { INR: 299_900, USD: 4_900 },
};

export const COUNTRIES = [
  { code: "IN", name: "India" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "SG", name: "Singapore" },
] as const;
export type CountryCode = (typeof COUNTRIES)[number]["code"];

export function currencyFor(country: string): SaasCurrency {
  return country === "IN" ? "INR" : "USD";
}

/** Only paying states count towards MRR (a trial or a failed card isn't revenue yet). */
export const MRR_STATUSES = ["active", "past_due"] as const satisfies readonly SubStatus[];

export const SAAS_LIMITS = { name: 80, email: 254 } as const;
