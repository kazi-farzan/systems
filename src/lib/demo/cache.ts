/**
 * Cache tags for the demos' database reads. Every read in a demo's queries.ts is
 * cached for up to a minute (the "demo" profile in next.config.ts) under its demo's
 * tag; every write clears that tag, so the visitor who made a change sees it at once.
 */
export const DEMO_TAG = {
  booking: "demo-booking",
  shop: "demo-shop",
  saas: "demo-saas",
  crm: "demo-crm",
} as const;
