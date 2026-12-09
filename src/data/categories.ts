/**
 * Block categories: the kinds of "slot" a system map can contain.
 * Phase 3's catalog plugs concrete options (PostgreSQL, Stripe...) into these.
 *
 * Each category belongs to a color GROUP. Memphis rule: each hue has one role.
 */

export type CategoryGroup = "frontend" | "backend" | "database" | "auth" | "services" | "hosting";

export type CategoryId =
  | "frontend"
  | "backend"
  | "database"
  | "auth"
  | "payments"
  | "storage"
  | "email"
  | "cache"
  | "analytics"
  | "hosting";

export type Category = {
  id: CategoryId;
  label: string;
  group: CategoryGroup;
  /** One plain-language line shown in the parts bin. */
  description: string;
};

export const CATEGORIES: Category[] = [
  { id: "frontend", label: "Frontend", group: "frontend", description: "What users see and click" },
  { id: "backend", label: "Backend", group: "backend", description: "Server logic and APIs" },
  { id: "database", label: "Database", group: "database", description: "Where data is stored" },
  { id: "auth", label: "Auth", group: "auth", description: "Sign-up, login, user accounts" },
  { id: "payments", label: "Payments", group: "services", description: "Taking money online" },
  { id: "storage", label: "Storage", group: "services", description: "Files, images, uploads" },
  { id: "email", label: "Email", group: "services", description: "Receipts, reminders" },
  {
    id: "cache",
    label: "Cache / queue",
    group: "services",
    description: "Speed-ups, background jobs",
  },
  { id: "analytics", label: "Analytics", group: "services", description: "Who uses what" },
  { id: "hosting", label: "Hosting", group: "hosting", description: "Where the app runs" },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<
  CategoryId,
  Category
>;

/**
 * Tailwind classes per group (tokens from globals.css).
 * `hex` is only for the minimap, which draws SVG and can't read Tailwind classes.
 */
export const GROUP_STYLES: Record<
  CategoryGroup,
  { fill: string; text: string; shadow: string; hex: string }
> = {
  frontend: {
    fill: "bg-accent",
    text: "text-on-accent",
    shadow: "shadow-memphis",
    hex: "#845ec2",
  },
  backend: { fill: "bg-yellow", text: "text-ink", shadow: "shadow-memphis", hex: "#ffc75f" },
  // Teal shadow would vanish under a teal card, so databases get black.
  database: { fill: "bg-teal", text: "text-ink", shadow: "shadow-memphis-black", hex: "#00c2a8" },
  auth: { fill: "bg-pink", text: "text-ink", shadow: "shadow-memphis", hex: "#ff6f91" },
  services: {
    fill: "bg-surface",
    text: "text-ink",
    shadow: "shadow-memphis-black",
    hex: "#ffffff",
  },
  hosting: {
    fill: "bg-yellow",
    text: "text-ink",
    shadow: "shadow-memphis-purple",
    hex: "#ffc75f",
  },
};

export function categoryStyle(id: CategoryId) {
  return GROUP_STYLES[CATEGORY_BY_ID[id].group];
}
