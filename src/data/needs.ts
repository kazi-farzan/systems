import type { CategoryId } from "./categories";

/**
 * What a project NEEDS, independent of which tools are chosen.
 * Presets (Phase 5) set these; in the builder they can be ticked by hand.
 * Rules compare needs against the chosen tools.
 */
export type NeedId =
  | "relational-reports"
  | "payments"
  | "user-accounts"
  | "email"
  | "file-uploads"
  | "realtime"
  | "background-jobs"
  | "india-customers"
  | "international-customers";

export type Need = {
  id: NeedId;
  label: string;
  /** If set, the map should contain a block of this category. */
  requiresCategory?: CategoryId;
};

export const NEEDS: Need[] = [
  { id: "relational-reports", label: "Reports that combine data (sales, bookings…)" },
  { id: "payments", label: "Takes payments", requiresCategory: "payments" },
  { id: "user-accounts", label: "User sign-up and login", requiresCategory: "auth" },
  { id: "email", label: "Sends emails (receipts, reminders)", requiresCategory: "email" },
  { id: "file-uploads", label: "File or image uploads", requiresCategory: "storage" },
  { id: "realtime", label: "Live updates (chat, live dashboards)" },
  { id: "background-jobs", label: "Long background jobs (imports, reports)" },
  { id: "india-customers", label: "Customers in India" },
  { id: "international-customers", label: "International customers" },
];

export const NEED_BY_ID = Object.fromEntries(NEEDS.map((n) => [n.id, n])) as Record<NeedId, Need>;
