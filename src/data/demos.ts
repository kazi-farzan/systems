import type { CardShadow } from "@/components/ui/Card";
import type { PresetId } from "./presets";

/** The four live demos, for the landing page, the demo index and the sitemap. */
export type DemoInfo = {
  slug: "shop" | "booking" | "saas" | "crm";
  href: string;
  /** The builder preset with the same system map. */
  presetId: PresetId;
  title: string;
  business: string;
  summary: string;
  /** What it proves about the backend, in one line each. */
  highlights: string[];
  shadow: CardShadow;
};

export const DEMOS: DemoInfo[] = [
  {
    slug: "booking",
    href: "/demo/booking",
    presetId: "booking",
    title: "Booking",
    business: "A wellness studio",
    summary: "A week and day calendar for five staff. Add, reschedule and cancel bookings.",
    highlights: [
      "Double booking blocked by the database itself",
      "Time zones handled (studio time is IST)",
      "Stats: bookings this week, busiest staff, cancellation rate",
    ],
    shadow: "teal",
  },
  {
    slug: "shop",
    href: "/demo/shop",
    presetId: "ecommerce",
    title: "Shop",
    business: "A homeware store",
    summary: "Products, orders and stock. Orders move pending → paid → shipped.",
    highlights: [
      "An order and its stock change save together, or not at all",
      "No overselling, even with two buyers at once",
      "Revenue chart and a low-stock alert",
    ],
    shadow: "pink",
  },
  {
    slug: "saas",
    href: "/demo/saas",
    presetId: "saas",
    title: "SaaS metrics",
    business: "A task-tracker startup",
    summary: "Accounts, plans and activity: the numbers a subscription business runs on.",
    highlights: [
      "MRR counted live from subscriptions, in INR and USD",
      "Plan changes keep history instead of rewriting it",
      "Signups and daily active users charts",
    ],
    shadow: "purple",
  },
  {
    slug: "crm",
    href: "/demo/crm",
    presetId: "crm",
    title: "Agency CRM",
    business: "A marketing agency",
    summary: "A drag-and-drop pipeline of leads, plus campaign results per client.",
    highlights: [
      "Drag a card: it's saved the moment you drop it",
      "Campaign numbers checked by the database (a funnel only narrows)",
      "Conversions, click-through rate and spend",
    ],
    shadow: "black",
  },
];
