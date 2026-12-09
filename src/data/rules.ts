import type { MapFacts, Rule, Slot } from "@/lib/rules-engine";
import { CATEGORY_BY_ID } from "./categories";
import { NEEDS } from "./needs";

/*
 * COMPATIBILITY RULES, checked against the whole map on every change.
 * Each rule returns the blocks it's about (or "map"), or null when all is fine.
 * Severity: info = worth knowing, warn = likely problem, bad = won't work as drawn.
 * Adding a rule = adding an object here. No UI code changes.
 */

// ── Small helpers so rules stay readable ──────────────────────────────

/** Hosting blocks that only run short-lived serverless functions (e.g. Vercel). */
function serverlessOnlyHosting(f: MapFacts): Slot[] {
  const hosting = f.inCategory("hosting").filter((s) => s.option);
  const serverless = hosting.filter(
    (s) => f.has(s, "serverless-friendly") && !f.has(s, "full-control"),
  );
  // Only "serverless-only" if every chosen host is serverless.
  return hosting.length > 0 && serverless.length === hosting.length ? serverless : [];
}

const ids = (slots: Slot[]) => slots.map((s) => s.id);

// ── The rules ─────────────────────────────────────────────────────────

const BASE_RULES: Rule[] = [
  {
    id: "wordpress-needs-mysql",
    severity: "bad",
    title: "WordPress needs MySQL or MariaDB",
    message: "WordPress only runs on MySQL or MariaDB. It can't use the database chosen here.",
    fix: "Switch the database to MySQL or MariaDB, or use a different frontend for this database.",
    check: (f) => {
      const wp = f.inCategory("frontend").filter((s) => f.is(s, "wordpress"));
      const dbs = f.inCategory("database").filter((s) => s.option);
      const compatible = dbs.some((s) => f.is(s, "mysql", "mariadb"));
      return wp.length > 0 && dbs.length > 0 && !compatible ? [...ids(wp), ...ids(dbs)] : null;
    },
  },
  {
    id: "nosql-reports",
    severity: "warn",
    title: "Reports are harder in NoSQL",
    message:
      "Reports that join orders, customers and products are harder in a NoSQL database: there are no joins, so data gets copied around.",
    fix: "Use a relational database (PostgreSQL, Neon, Supabase) for the core data. NoSQL can still handle realtime extras.",
    check: (f) =>
      f.needs.has("relational-reports")
        ? ids(f.inCategory("database").filter((s) => f.has(s, "nosql")))
        : null,
  },
  {
    id: "serverless-connection-limits",
    severity: "warn",
    title: "Serverless + database connection limits",
    message:
      "Serverless hosting starts many short-lived copies of your code, each opening database connections. A traditional database server can run out of connections under load.",
    fix: "Add a connection pooler (e.g. PgBouncer for Postgres, ProxySQL for MySQL), or use a database with a serverless driver such as Neon.",
    check: (f) => {
      if (serverlessOnlyHosting(f).length === 0) return null;
      return ids(
        f
          .inCategory("database")
          .filter(
            (s) =>
              f.has(s, "relational") &&
              !f.has(s, "connection-pooling") &&
              !f.has(s, "serverless-friendly"),
          ),
      );
    },
  },
  {
    id: "server-backend-on-serverless",
    severity: "warn",
    title: "This backend needs an always-on server",
    message:
      "This backend is designed to run as a long-lived server, but the only hosting on the map runs short-lived serverless functions.",
    fix: "Host the backend on a server (DigitalOcean, AWS, a VPS), or move the logic into Next.js API routes.",
    check: (f) => {
      if (serverlessOnlyHosting(f).length === 0) return null;
      return ids(
        f
          .inCategory("backend")
          .filter((s) => f.has(s, "long-running-jobs") && f.has(s, "self-hosted")),
      );
    },
  },
  {
    id: "background-jobs-on-serverless",
    severity: "warn",
    title: "Long background jobs on serverless hosting",
    message:
      "Serverless functions stop after a few minutes, so long imports or report generation can be cut off.",
    fix: "Add a queue (e.g. Upstash QStash) that splits work into small steps, or run a worker on a server host.",
    check: (f) => {
      if (!f.needs.has("background-jobs")) return null;
      const hosts = serverlessOnlyHosting(f);
      const hasQueue = f.slots.some((s) => f.has(s, "queues") && s.category !== "backend");
      return hosts.length > 0 && !hasQueue ? ids(hosts) : null;
    },
  },
  {
    id: "firebase-auth-other-db",
    severity: "info",
    title: "Users live in two systems",
    message:
      "Firebase Auth with a non-Firebase database works, but you manage user IDs across two systems.",
    fix: "Store the Firebase user ID on your own users table, or choose an auth that lives with your database.",
    check: (f) => {
      const auth = f.inCategory("auth").filter((s) => f.is(s, "firebase-auth"));
      const otherDb = f.inCategory("database").some((s) => s.option && !f.is(s, "firestore"));
      return otherDb ? ids(auth) : null;
    },
  },
  {
    id: "supabase-auth-other-db",
    severity: "info",
    title: "Supabase Auth works best with Supabase",
    message:
      "Supabase Auth's biggest benefit, row-level security, only protects data in the Supabase database.",
    fix: "Use Supabase as the database too, or pick an auth that suits your database (Clerk, Auth.js).",
    check: (f) => {
      const auth = f.inCategory("auth").filter((s) => f.is(s, "supabase-auth"));
      const dbs = f.inCategory("database").filter((s) => s.option);
      const hasSupabase = dbs.some((s) => f.is(s, "supabase"));
      return dbs.length > 0 && !hasSupabase ? ids(auth) : null;
    },
  },
  {
    id: "razorpay-india",
    severity: "info",
    title: "Razorpay is built for India",
    message: "Razorpay is the best fit for Indian customers (UPI, netbanking, wallets).",
    fix: "For international customers, add Stripe alongside it.",
    check: (f) => ids(f.inCategory("payments").filter((s) => f.is(s, "razorpay"))),
  },
  {
    id: "international-payments-missing",
    severity: "warn",
    title: "No international payments",
    message:
      "The project has international customers, but no payment option here handles them well.",
    fix: "Add Stripe or PayPal.",
    check: (f) => {
      if (!f.needs.has("international-customers")) return null;
      const pay = f.inCategory("payments").filter((s) => s.option);
      return pay.length > 0 && !pay.some((s) => f.has(s, "international-payments"))
        ? ids(pay)
        : null;
    },
  },
  {
    id: "india-payments-missing",
    severity: "info",
    title: "Indian customers may want UPI",
    message: "Many Indian customers prefer UPI, which is better covered by Razorpay.",
    fix: "Consider adding Razorpay for customers in India.",
    check: (f) => {
      if (!f.needs.has("india-customers")) return null;
      const pay = f.inCategory("payments").filter((s) => s.option);
      return pay.length > 0 && !pay.some((s) => f.has(s, "upi")) ? ids(pay) : null;
    },
  },
  {
    id: "realtime-missing",
    severity: "info",
    title: "Live updates need extra work",
    message:
      "The project needs live updates, but neither the database nor the backend provides them out of the box.",
    fix: "Use a database with realtime built in (Firestore, Supabase), or a backend with websockets (Express, FastAPI).",
    check: (f) => {
      if (!f.needs.has("realtime")) return null;
      const dbs = f.inCategory("database").filter((s) => s.option);
      const ok =
        dbs.some((s) => f.has(s, "realtime")) ||
        f.inCategory("backend").some((s) => f.has(s, "websockets"));
      return dbs.length > 0 && !ok ? ids(dbs) : null;
    },
  },
  {
    id: "firebase-blaze",
    severity: "info",
    title: "Needs Firebase's Blaze plan",
    message:
      "This Firebase service requires the pay-as-you-go Blaze plan (a card on file). A free quota still applies.",
    fix: "Set a budget alert in Google Cloud so usage can't surprise you.",
    check: (f) => ids(f.slots.filter((s) => f.is(s, "firebase-functions", "firebase-storage"))),
  },
  {
    id: "duplicate-auth",
    severity: "info",
    title: "Two login systems",
    message: "There are two Auth blocks, so user accounts would be split between them.",
    fix: "Keep one auth system unless the split is deliberate (e.g. staff vs customers).",
    check: (f) => {
      const auth = f.inCategory("auth");
      return auth.length > 1 ? ids(auth) : null;
    },
  },
  {
    id: "no-hosting",
    severity: "info",
    title: "Where will this run?",
    message: "The map has an app but no Hosting block.",
    fix: "Add a Hosting block (Vercel, DigitalOcean, a VPS…).",
    check: (f) =>
      f.inCategory("hosting").length === 0 &&
      (f.inCategory("frontend").length > 0 || f.inCategory("backend").length > 0)
        ? "map"
        : null,
  },
  {
    id: "empty-slot",
    severity: "info",
    title: "No option chosen",
    message: "This block doesn't have a tool chosen yet.",
    fix: "Pick an option from the block's dropdown or the parts bin.",
    check: (f) => ids(f.slots.filter((s) => !s.option)),
  },
  {
    id: "disconnected",
    severity: "info",
    title: "Not connected",
    message: "This block isn't connected to anything.",
    fix: "Drag from a handle to connect it, or remove it if it isn't needed.",
    check: (f) => {
      if (f.slots.length < 2) return null;
      const linked = new Set(f.edges.flatMap((e) => [e.source, e.target]));
      return ids(f.slots.filter((s) => !linked.has(s.id)));
    },
  },
];

/** "Needs payments but there's no Payments block", one rule per need with a required category. */
const MISSING_SLOT_RULES: Rule[] = NEEDS.filter((n) => n.requiresCategory).map((need) => {
  const category = CATEGORY_BY_ID[need.requiresCategory!];
  return {
    id: `missing-${category.id}`,
    severity: "warn",
    title: `Missing a ${category.label} block`,
    message: `The project needs “${need.label.toLowerCase()}”, but the map has no ${category.label} block.`,
    fix: `Drag a ${category.label} option from the parts bin onto the canvas.`,
    check: (f) => (f.needs.has(need.id) && f.inCategory(category.id).length === 0 ? "map" : null),
  };
});

export const RULES: Rule[] = [...BASE_RULES, ...MISSING_SLOT_RULES];
