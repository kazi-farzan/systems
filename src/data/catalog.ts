import type { CategoryId } from "./categories";

/**
 * THE CATALOG: every tech option the builder knows about.
 * Adding an option = adding an object below. No UI code changes needed.
 *
 * `capabilities` are tags the app reasons with: the swap toast compares them
 * ("+relational joins, −realtime sync built in") and the rules engine (Phase 4)
 * checks them ("NoSQL + heavy reports -> warn").
 */

export type Capability =
  // platform & language
  | "web"
  | "mobile-app"
  | "cross-platform"
  | "ssr"
  | "seo-friendly"
  | "cms"
  | "static-hosting"
  | "typescript"
  | "node"
  | "python"
  | "php"
  // runtime
  | "serverless-friendly"
  | "long-running-jobs"
  | "scheduled-jobs"
  | "queues"
  | "websockets"
  // data
  | "relational"
  | "sql"
  | "transactions"
  | "nosql"
  | "realtime"
  | "offline-sync"
  | "row-level-security"
  | "connection-pooling"
  | "key-value"
  | "rate-limiting"
  // ownership
  | "managed"
  | "self-hosted"
  | "open-source"
  | "full-control"
  // auth
  | "prebuilt-ui"
  | "social-login"
  | "multi-factor"
  | "phone-otp"
  // payments
  | "international-payments"
  | "india-payments"
  | "upi"
  | "subscriptions"
  // storage & email
  | "s3-compatible"
  | "no-egress-fees"
  | "cdn"
  | "transactional-email"
  | "marketing-email"
  // analytics
  | "product-analytics"
  | "session-replay"
  | "feature-flags"
  | "web-analytics"
  // hosting
  | "git-deploys"
  | "preview-deploys"
  | "auto-scaling";

/** Plain-language names, used in toasts and badges. */
export const CAPABILITY_LABELS: Record<Capability, string> = {
  web: "runs in the browser",
  "mobile-app": "native mobile app",
  "cross-platform": "one codebase for Android + iOS",
  ssr: "server rendering",
  "seo-friendly": "good for SEO",
  cms: "content editing for non-developers",
  "static-hosting": "hosts as static files",
  typescript: "TypeScript",
  node: "Node.js",
  python: "Python",
  php: "PHP",
  "serverless-friendly": "serverless-friendly",
  "long-running-jobs": "long-running jobs",
  "scheduled-jobs": "scheduled jobs",
  queues: "job queues",
  websockets: "websockets",
  relational: "relational joins",
  sql: "SQL reports",
  transactions: "safe transactions",
  nosql: "flexible NoSQL documents",
  realtime: "realtime sync built in",
  "offline-sync": "offline sync",
  "row-level-security": "row-level security",
  "connection-pooling": "built-in connection pooling",
  "key-value": "key-value caching",
  "rate-limiting": "rate limiting",
  managed: "fully managed",
  "self-hosted": "can self-host",
  "open-source": "open source",
  "full-control": "full server control",
  "prebuilt-ui": "ready-made login screens",
  "social-login": "Google/GitHub login",
  "multi-factor": "two-factor login",
  "phone-otp": "phone OTP login",
  "international-payments": "international payments",
  "india-payments": "Indian payment methods",
  upi: "UPI",
  subscriptions: "subscriptions",
  "s3-compatible": "S3-compatible API",
  "no-egress-fees": "no download fees",
  cdn: "global CDN",
  "transactional-email": "transactional email",
  "marketing-email": "marketing campaigns",
  "product-analytics": "in-app product analytics",
  "session-replay": "session replays",
  "feature-flags": "feature flags",
  "web-analytics": "website traffic stats",
  "git-deploys": "deploy on git push",
  "preview-deploys": "preview links per change",
  "auto-scaling": "auto-scaling",
};

/** [min, max] in USD per month. */
export type MoneyRange = readonly [min: number, max: number];

/**
 * Rough monthly cost at three scales (see COST_SCALES). Researched from official pricing
 * pages on COST_LAST_CHECKED. These are estimates for conversations, not quotes.
 */
export type CostEstimate = {
  small: MoneyRange;
  medium: MoneyRange;
  large: MoneyRange;
  /** What the numbers are based on, in plain language. */
  note: string;
  /** Fees charged per sale (payments), on top of the monthly figure. */
  perTransaction?: string;
  sourceUrl: string;
  /** yes = all figures read from the pricing page; partly / no = some are rough or unverified. */
  verified: "yes" | "partly" | "no";
  /** Options billed on one shared plan (e.g. Supabase DB + Auth): totals count the group once. */
  billingGroup?: string;
};

export type CatalogOption = {
  id: string;
  name: string;
  category: CategoryId;
  /** One sentence a client can understand. */
  summary: string;
  pros: string[];
  cons: string[];
  goodFor: string[];
  capabilities: Capability[];
  cost: CostEstimate;
  learnMoreUrl: string;
};

// Options are written without costs; costs live in COSTS below (same file) and are merged in.
const OPTIONS: Omit<CatalogOption, "cost">[] = [
  // ───────────── FRONTEND ─────────────
  {
    id: "nextjs",
    name: "Next.js",
    category: "frontend",
    summary:
      "A React framework that renders pages on the server, so sites load fast and show up well in Google.",
    pros: [
      "Pages and backend code live in one project",
      "Fast first load and strong SEO from server rendering",
      "Deploys in minutes to Vercel",
    ],
    cons: [
      "More concepts to learn than plain React",
      "Some features work best on Vercel's hosting",
      "Frequent major versions mean regular upgrades",
    ],
    goodFor: ["Marketing sites with dashboards", "E-commerce stores", "SaaS apps"],
    capabilities: ["web", "ssr", "seo-friendly", "typescript", "serverless-friendly"],
    learnMoreUrl: "https://nextjs.org",
  },
  {
    id: "react-vite",
    name: "React (Vite)",
    category: "frontend",
    summary:
      "A React app that runs entirely in the browser and talks to a separate backend through an API.",
    pros: [
      "Simple mental model: just a browser app",
      "Very fast development server",
      "Hosts anywhere as static files",
    ],
    cons: [
      "Weaker SEO: content is built in the browser",
      "Always needs a separate backend",
      "You pick routing and data libraries yourself",
    ],
    goodFor: ["Admin panels", "Internal dashboards", "Apps behind a login"],
    capabilities: ["web", "typescript", "static-hosting"],
    learnMoreUrl: "https://vite.dev",
  },
  {
    id: "wordpress",
    name: "WordPress",
    category: "frontend",
    summary:
      "The world's most popular website builder: pages and posts are edited in a friendly admin panel.",
    pros: [
      "Non-technical staff can edit content",
      "Huge plugin and theme ecosystem",
      "Runs on almost any hosting",
    ],
    cons: [
      "Plugins can slow the site or open security holes if not updated",
      "Custom app features get messy fast",
      "Tied to PHP and MySQL/MariaDB",
    ],
    goodFor: ["Content and marketing sites", "Blogs", "Small shops (WooCommerce)"],
    capabilities: ["web", "cms", "seo-friendly", "php", "self-hosted", "open-source"],
    learnMoreUrl: "https://wordpress.org",
  },
  {
    id: "flutter",
    name: "Flutter",
    category: "frontend",
    summary: "Google's toolkit for building one app that runs on both Android and iOS.",
    pros: [
      "One codebase for Android and iOS",
      "Smooth, pixel-consistent custom UI",
      "Strong Firebase integration",
    ],
    cons: [
      "Uses Dart, which fewer developers know than JavaScript",
      "Larger app download size",
      "Its web version suits apps more than content sites",
    ],
    goodFor: ["Consumer mobile apps", "Apps with highly custom designs"],
    capabilities: ["mobile-app", "cross-platform"],
    learnMoreUrl: "https://flutter.dev",
  },
  {
    id: "react-native",
    name: "React Native",
    category: "frontend",
    summary: "Build real Android and iOS apps with React and JavaScript.",
    pros: [
      "Reuses React skills, and some code, from the web app",
      "Native look and feel",
      "Expo makes builds and over-the-air updates easier",
    ],
    cons: [
      "Some native features need extra setup",
      "App-store review slows releases",
      "Heavy animations need performance tuning",
    ],
    goodFor: ["Teams that already use React", "Companion apps for a web product"],
    capabilities: ["mobile-app", "cross-platform", "typescript"],
    learnMoreUrl: "https://reactnative.dev",
  },

  // ───────────── BACKEND ─────────────
  {
    id: "nextjs-api",
    name: "Next.js API routes",
    category: "backend",
    summary:
      "Backend code (route handlers and server actions) that lives inside the Next.js app itself.",
    pros: [
      "No separate server to run or deploy",
      "Frontend and backend share the same TypeScript types",
      "Scales automatically on serverless hosting",
    ],
    cons: [
      "Not for long-running jobs: functions time out",
      "Tied to a Next.js frontend",
      "Database connections need pooling or a serverless driver",
    ],
    goodFor: ["Dashboards and CRUD apps", "MVPs", "Forms and webhooks"],
    capabilities: ["node", "typescript", "serverless-friendly"],
    learnMoreUrl: "https://nextjs.org/docs/app/getting-started/route-handlers",
  },
  {
    id: "express",
    name: "Node.js + Express",
    category: "backend",
    summary: "A classic, minimal Node.js web server that you run yourself.",
    pros: [
      "Simple and very widely known",
      "Runs long jobs, websockets, anything",
      "Huge middleware ecosystem",
    ],
    cons: [
      "You manage the server, scaling and uptime",
      "No structure by default, so it can get messy",
      "Deployed separately from the frontend",
    ],
    goodFor: ["APIs for mobile apps", "Realtime / websocket features", "Background workers"],
    capabilities: ["node", "typescript", "long-running-jobs", "websockets", "self-hosted"],
    learnMoreUrl: "https://expressjs.com",
  },
  {
    id: "fastapi",
    name: "Python FastAPI",
    category: "backend",
    summary: "A modern Python framework for fast APIs that document themselves.",
    pros: [
      "Interactive API docs generated automatically",
      "Direct access to Python's data and AI libraries",
      "Input validation from type hints",
    ],
    cons: [
      "A second language next to a JavaScript frontend",
      "You host and scale the server",
      "Async Python has a learning curve",
    ],
    goodFor: ["AI and machine-learning features", "Data-heavy APIs"],
    capabilities: ["python", "long-running-jobs", "websockets", "self-hosted", "open-source"],
    learnMoreUrl: "https://fastapi.tiangolo.com",
  },
  {
    id: "laravel",
    name: "Laravel (PHP)",
    category: "backend",
    summary: "A full-featured PHP framework with login, queues, email and database tools included.",
    pros: [
      "Batteries included: auth, queues, mail, scheduler",
      "Runs on affordable VPS and shared hosting",
      "Mature, well-documented ecosystem",
    ],
    cons: [
      "PHP, separate from a JavaScript frontend",
      "Traditional server hosting rather than serverless",
      "Heavier than needed for a tiny API",
    ],
    goodFor: ["Agency client projects", "Business back-offices"],
    capabilities: [
      "php",
      "long-running-jobs",
      "queues",
      "scheduled-jobs",
      "self-hosted",
      "open-source",
    ],
    learnMoreUrl: "https://laravel.com",
  },
  {
    id: "firebase-functions",
    name: "Firebase Cloud Functions",
    category: "backend",
    summary: "Small pieces of backend code that run on Google's servers when something happens.",
    pros: [
      "No servers to manage",
      "Triggers on database changes, logins and schedules",
      "Tight integration with Firestore and Firebase Auth",
    ],
    cons: [
      "Requires Firebase's pay-as-you-go (Blaze) plan",
      "Cold starts can add delay",
      "Ties the backend to Google's platform",
    ],
    goodFor: ["Firebase-based apps", "Event-driven tasks"],
    capabilities: ["node", "typescript", "serverless-friendly", "scheduled-jobs", "managed"],
    learnMoreUrl: "https://firebase.google.com/docs/functions",
  },

  // ───────────── DATABASE ─────────────
  {
    id: "postgresql",
    name: "PostgreSQL",
    category: "database",
    summary:
      "The most capable open-source relational database: tables, relationships and powerful SQL.",
    pros: [
      "Strong for reports that join many tables",
      "Constraints keep data correct (e.g. no double bookings)",
      "Runs anywhere, with many managed hosts",
    ],
    cons: [
      "You design the table structure up front",
      "Live updates to the browser need extra tools",
      "Serverless apps need pooling or a serverless driver",
    ],
    goodFor: ["E-commerce", "Bookings", "SaaS", "Anything with reports"],
    capabilities: ["relational", "sql", "transactions", "open-source", "self-hosted", "managed"],
    learnMoreUrl: "https://www.postgresql.org",
  },
  {
    id: "neon",
    name: "Neon (Postgres)",
    category: "database",
    summary: "Serverless PostgreSQL that sleeps when idle and wakes on the next request.",
    pros: [
      "Real Postgres: SQL, joins, constraints",
      "Serverless driver and built-in pooling suit Vercel",
      "Branching: instant copies of the database for testing",
    ],
    cons: [
      "First request after idle has a short wake-up delay",
      "Database only: no built-in auth or file storage",
      "Newer company than the big cloud providers",
    ],
    goodFor: ["Next.js apps on Vercel", "Side projects and demos", "SaaS"],
    capabilities: [
      "relational",
      "sql",
      "transactions",
      "managed",
      "serverless-friendly",
      "connection-pooling",
    ],
    learnMoreUrl: "https://neon.com",
  },
  {
    id: "mysql",
    name: "MySQL",
    category: "database",
    summary: "A popular relational database, the default on most shared and PHP hosting.",
    pros: [
      "Supported by nearly every host",
      "Fast for typical web-app workloads",
      "Huge community and tooling",
    ],
    cons: [
      "Fewer advanced features than PostgreSQL",
      "Owned by Oracle",
      "Serverless apps need connection pooling",
    ],
    goodFor: ["WordPress and PHP apps", "Traditional web apps"],
    capabilities: ["relational", "sql", "transactions", "open-source", "self-hosted", "managed"],
    learnMoreUrl: "https://www.mysql.com",
  },
  {
    id: "mariadb",
    name: "MariaDB",
    category: "database",
    summary: "A community-built fork of MySQL that works as a drop-in replacement.",
    pros: [
      "Open source and community-governed",
      "Compatible with MySQL apps and tools",
      "Common on Linux and VPS hosting",
    ],
    cons: [
      "Fewer serverless-friendly managed hosts than Postgres",
      "Slowly drifting from MySQL on newer features",
      "Serverless apps need connection pooling",
    ],
    goodFor: ["VPS-hosted apps", "Replacing MySQL"],
    capabilities: ["relational", "sql", "transactions", "open-source", "self-hosted", "managed"],
    learnMoreUrl: "https://mariadb.org",
  },
  {
    id: "mongodb",
    name: "MongoDB",
    category: "database",
    summary: "A document database that stores flexible JSON-like records instead of tables.",
    pros: [
      "Flexible structure, quick to start",
      "Nested data fits naturally",
      "Managed hosting through MongoDB Atlas",
    ],
    cons: [
      "Reports across collections are harder than SQL joins",
      "Data often gets duplicated",
      "Multi-document transactions are less natural",
    ],
    goodFor: ["Catalogs with varied fields", "Event logs", "Prototypes"],
    capabilities: ["nosql", "managed", "self-hosted"],
    learnMoreUrl: "https://www.mongodb.com",
  },
  {
    id: "firestore",
    name: "Firebase Firestore",
    category: "database",
    summary: "Google's realtime NoSQL database: apps get live updates the moment data changes.",
    pros: [
      "Realtime sync built in",
      "Offline support on mobile and web",
      "Apps can talk to it directly, guarded by security rules",
    ],
    cons: [
      "No joins: reports are hard",
      "Per-read pricing can surprise at scale",
      "Ties your data to Google's platform",
    ],
    goodFor: ["Chat and live collaboration", "Mobile apps"],
    capabilities: ["realtime", "offline-sync", "nosql", "serverless-friendly", "managed"],
    learnMoreUrl: "https://firebase.google.com/docs/firestore",
  },
  {
    id: "supabase",
    name: "Supabase (Postgres)",
    category: "database",
    summary: "Hosted PostgreSQL with login, file storage, realtime and instant APIs bundled in.",
    pros: [
      "Real Postgres with SQL and joins",
      "Auth, storage and realtime included",
      "Row-level security protects data per user",
    ],
    cons: [
      "Free projects pause after a period of inactivity",
      "Many features to learn",
      "Extras tie you in, though the database itself is portable",
    ],
    goodFor: ["All-in-one MVPs", "Apps that need SQL and realtime"],
    capabilities: [
      "relational",
      "sql",
      "transactions",
      "realtime",
      "row-level-security",
      "connection-pooling",
      "managed",
      "open-source",
    ],
    learnMoreUrl: "https://supabase.com",
  },

  // ───────────── AUTH ─────────────
  {
    id: "clerk",
    name: "Clerk",
    category: "auth",
    summary: "Drop-in sign-up and login with ready-made screens and user management.",
    pros: [
      "Ready-made, polished login screens",
      "Social login and two-factor out of the box",
      "Excellent Next.js support",
    ],
    cons: [
      "User accounts live with a third party",
      "Price grows with monthly active users",
      "Less control over unusual login flows",
    ],
    goodFor: ["SaaS apps", "Fast launches"],
    capabilities: ["managed", "prebuilt-ui", "social-login", "multi-factor"],
    learnMoreUrl: "https://clerk.com",
  },
  {
    id: "authjs",
    name: "Auth.js",
    category: "auth",
    summary: "An open-source login library (formerly NextAuth.js) that runs inside your own app.",
    pros: [
      "Free and open source",
      "Users stay in your own database",
      "Many sign-in providers (Google, GitHub...)",
    ],
    cons: [
      "You build the login screens",
      "More setup and security responsibility",
      "Now maintained by the Better Auth team, who point new projects to Better Auth",
    ],
    goodFor: ["Projects that must own user data", "Budget-sensitive apps"],
    capabilities: ["open-source", "self-hosted", "social-login"],
    learnMoreUrl: "https://authjs.dev",
  },
  {
    id: "supabase-auth",
    name: "Supabase Auth",
    category: "auth",
    summary: "Login and user accounts built into Supabase, tied to database permissions.",
    pros: [
      "Works with Postgres row-level security",
      "Email, magic link and social login",
      "Users are stored in your own Postgres",
    ],
    cons: [
      "Best when the database is also Supabase",
      "Fewer ready-made screens than Clerk",
      "Another Supabase feature to configure",
    ],
    goodFor: ["Supabase-based apps"],
    capabilities: ["managed", "social-login", "multi-factor", "row-level-security"],
    learnMoreUrl: "https://supabase.com/auth",
  },
  {
    id: "firebase-auth",
    name: "Firebase Auth",
    category: "auth",
    summary: "Google's login service for web and mobile apps.",
    pros: [
      "Very easy on mobile",
      "Many providers, including phone OTP",
      "Works directly with Firestore security rules",
    ],
    cons: [
      "User IDs live in Firebase: extra work with other databases",
      "Limited custom user data",
      "Ties accounts to Google's platform",
    ],
    goodFor: ["Mobile apps", "Firebase-based apps"],
    capabilities: ["managed", "social-login", "phone-otp", "multi-factor"],
    learnMoreUrl: "https://firebase.google.com/docs/auth",
  },

  // ───────────── PAYMENTS ─────────────
  {
    id: "stripe",
    name: "Stripe",
    category: "payments",
    summary: "Global card payments, subscriptions and invoices with excellent developer tools.",
    pros: [
      "Polished checkout and subscription billing",
      "Excellent docs and a full test mode",
      "Many countries and currencies",
    ],
    cons: [
      "Indian methods like UPI are better covered by Razorpay",
      "Per-transaction fees",
      "Account reviews can hold payouts",
    ],
    goodFor: ["International customers", "SaaS subscriptions"],
    capabilities: ["international-payments", "subscriptions", "managed"],
    learnMoreUrl: "https://stripe.com",
  },
  {
    id: "razorpay",
    name: "Razorpay",
    category: "payments",
    summary: "India's leading payment gateway: UPI, cards, netbanking and wallets.",
    pros: [
      "UPI and all major Indian payment methods",
      "Built for Indian businesses and INR settlement",
      "Subscriptions and payment links",
    ],
    cons: [
      "Mainly for businesses registered in India",
      "International cards need extra approval",
      "Fewer global currencies than Stripe",
    ],
    goodFor: ["Indian customers", "Local services and shops"],
    capabilities: ["india-payments", "upi", "subscriptions", "managed"],
    learnMoreUrl: "https://razorpay.com",
  },
  {
    id: "paypal",
    name: "PayPal",
    category: "payments",
    summary: "A trusted wallet checkout that buyers worldwide already have accounts for.",
    pros: [
      "Buyers trust it and many already have accounts",
      "Card details never touch your site",
      "Quick to add",
    ],
    cons: [
      "Cross-border fees are often higher",
      "Developer experience feels dated",
      "Disputes tend to favor buyers",
    ],
    goodFor: ["International one-off sales", "Marketplaces"],
    capabilities: ["international-payments", "managed"],
    learnMoreUrl: "https://developer.paypal.com",
  },

  // ───────────── STORAGE ─────────────
  {
    id: "s3",
    name: "AWS S3",
    category: "storage",
    summary: "Amazon's file storage: the industry standard for uploads, images and backups.",
    pros: ["Extremely reliable", "Huge ecosystem of tools", "Fine-grained permissions"],
    cons: [
      "The AWS console is complex",
      "Charges for downloads (egress)",
      "Permissions (IAM) are easy to get wrong",
    ],
    goodFor: ["Backups", "User uploads at scale"],
    capabilities: ["s3-compatible", "managed"],
    learnMoreUrl: "https://aws.amazon.com/s3/",
  },
  {
    id: "r2",
    name: "Cloudflare R2",
    category: "storage",
    summary: "S3-compatible file storage from Cloudflare with no download (egress) fees.",
    pros: [
      "No egress fees for downloads",
      "Works with S3 tools and libraries",
      "Pairs with Cloudflare's global network",
    ],
    cons: [
      "Fewer advanced features than S3",
      "One more vendor to manage",
      "Some S3 features are unsupported",
    ],
    goodFor: ["Image-heavy sites", "Public downloads"],
    capabilities: ["s3-compatible", "no-egress-fees", "cdn", "managed"],
    learnMoreUrl: "https://developers.cloudflare.com/r2/",
  },
  {
    id: "firebase-storage",
    name: "Firebase Storage",
    category: "storage",
    summary: "File storage for Firebase apps, secured with the same rules as Firestore.",
    pros: [
      "Easy uploads straight from mobile and web apps",
      "Security rules control who can read what",
      "Works with Firebase Auth",
    ],
    cons: [
      "Needs the pay-as-you-go Blaze plan (since Feb 2026); a free quota still applies",
      "Less flexible outside Firebase",
      "Ties files to Google's platform",
    ],
    goodFor: ["Firebase mobile apps", "Profile photos and user uploads"],
    capabilities: ["managed"],
    learnMoreUrl: "https://firebase.google.com/docs/storage",
  },

  // ───────────── EMAIL ─────────────
  {
    id: "resend",
    name: "Resend",
    category: "email",
    summary: "A developer-friendly email API for receipts, reminders and sign-in emails.",
    pros: [
      "Simple, modern API",
      "Design emails as React components (React Email)",
      "Good deliverability tooling",
    ],
    cons: [
      "Younger company",
      "Marketing-campaign features are less mature",
      "Needs DNS setup on your domain",
    ],
    goodFor: ["Receipts and reminders", "Next.js apps"],
    capabilities: ["transactional-email", "managed"],
    learnMoreUrl: "https://resend.com",
  },
  {
    id: "sendgrid",
    name: "SendGrid",
    category: "email",
    summary: "A long-established platform for both transactional and marketing email.",
    pros: [
      "Handles very high volumes",
      "Marketing campaigns and transactional email in one place",
      "Mature template tools",
    ],
    cons: ["Complex dashboard", "Older developer experience", "Needs DNS setup on your domain"],
    goodFor: ["High-volume senders", "Newsletters plus receipts"],
    capabilities: ["transactional-email", "marketing-email", "managed"],
    learnMoreUrl: "https://sendgrid.com",
  },

  // ───────────── CACHE / QUEUES ─────────────
  {
    id: "upstash-redis",
    name: "Redis (Upstash)",
    category: "cache",
    summary: "Serverless Redis: a very fast key-value store for caching, rate limits and queues.",
    pros: [
      "HTTP API works from serverless functions",
      "Ready-made rate limiting",
      "Queues and scheduled messages (QStash)",
    ],
    cons: [
      "Not a main database",
      "One more service to manage",
      "Per-request pricing adds up at high volume",
    ],
    goodFor: ["Rate limiting", "Caching slow queries", "Background jobs on Vercel"],
    capabilities: ["key-value", "rate-limiting", "queues", "serverless-friendly", "managed"],
    learnMoreUrl: "https://upstash.com",
  },

  // ───────────── ANALYTICS ─────────────
  {
    id: "posthog",
    name: "PostHog",
    category: "analytics",
    summary: "Product analytics, session replays and feature flags in one open-source tool.",
    pros: [
      "Shows what users actually do inside the app",
      "Replays, feature flags and A/B tests included",
      "Can self-host or use EU hosting",
    ],
    cons: [
      "More complex than simple page counts",
      "Adds a sizeable script to the page",
      "Many features to configure",
    ],
    goodFor: ["SaaS products", "Improving onboarding"],
    capabilities: [
      "product-analytics",
      "session-replay",
      "feature-flags",
      "open-source",
      "managed",
    ],
    learnMoreUrl: "https://posthog.com",
  },
  {
    id: "google-analytics",
    name: "Google Analytics",
    category: "analytics",
    summary: "Google's widely used website traffic analytics (GA4).",
    pros: [
      "Free for most sites",
      "Connects to Google Ads and Search Console",
      "Familiar to most clients",
    ],
    cons: [
      "The GA4 interface is confusing",
      "Needs cookie consent in many regions",
      "Privacy concerns for some audiences",
    ],
    goodFor: ["Marketing sites", "Tracking ad campaigns"],
    capabilities: ["web-analytics", "managed"],
    learnMoreUrl: "https://marketingplatform.google.com/about/analytics/",
  },

  // ───────────── HOSTING ─────────────
  {
    id: "vercel",
    name: "Vercel",
    category: "hosting",
    summary: "Hosting from the makers of Next.js: push to GitHub and the site is live.",
    pros: [
      "Deploys on every git push, with preview links",
      "Global CDN and automatic scaling",
      "Built-in cron jobs and serverless functions",
    ],
    cons: [
      "Functions have time limits (5 minutes on the free Hobby plan)",
      "Free Hobby cron jobs run at most once a day",
      "Costs can jump with heavy traffic",
    ],
    goodFor: ["Next.js apps", "Marketing sites", "MVPs"],
    capabilities: [
      "serverless-friendly",
      "git-deploys",
      "preview-deploys",
      "cdn",
      "scheduled-jobs",
      "auto-scaling",
      "managed",
    ],
    learnMoreUrl: "https://vercel.com",
  },
  {
    id: "aws",
    name: "AWS",
    category: "hosting",
    summary: "Amazon Web Services: every hosting building block, from servers to serverless.",
    pros: [
      "Anything, at any scale",
      "Mature and very reliable",
      "Many regions, including Mumbai and Hyderabad",
    ],
    cons: ["Steep learning curve", "Complex billing", "Easy to misconfigure"],
    goodFor: ["Large or regulated projects", "Teams with DevOps skills"],
    capabilities: [
      "full-control",
      "long-running-jobs",
      "serverless-friendly",
      "auto-scaling",
      "managed",
    ],
    learnMoreUrl: "https://aws.amazon.com",
  },
  {
    id: "digitalocean",
    name: "DigitalOcean",
    category: "hosting",
    summary: "Simple cloud servers (Droplets) plus an app platform and managed databases.",
    pros: ["Much simpler than AWS", "Predictable monthly pricing", "Managed databases available"],
    cons: [
      "Fewer services than the big clouds",
      "On Droplets you maintain the server",
      "Scaling is more manual",
    ],
    goodFor: ["Small and medium apps", "Express or Laravel backends"],
    capabilities: ["full-control", "long-running-jobs", "managed", "self-hosted"],
    learnMoreUrl: "https://www.digitalocean.com",
  },
  {
    id: "hostinger-vps",
    name: "Hostinger VPS",
    category: "hosting",
    summary: "A budget virtual private server: your own Linux machine that can run anything.",
    pros: ["Low price", "Full root control", "Database, backend and cron jobs all on one box"],
    cons: [
      "You handle updates, security and backups",
      "One server = one point of failure",
      "Scaling is manual",
    ],
    goodFor: ["Budget projects", "Agencies hosting several small sites"],
    capabilities: ["full-control", "long-running-jobs", "self-hosted"],
    learnMoreUrl: "https://www.hostinger.com/vps-hosting",
  },
];

// ═════════════════════════════════════════════════════════════════════════════
// COSTS: rough monthly estimates. Researched from official pricing pages.
// Update COST_LAST_CHECKED whenever these are re-checked.
// ═════════════════════════════════════════════════════════════════════════════

export const COST_LAST_CHECKED = "2026-12-10";

export const COST_SCALES = {
  small: "Small: MVP or side project, up to ~1,000 monthly users",
  medium: "Medium: growing business, ~10,000 monthly users",
  large: "Large: established product, ~100,000 monthly users",
} as const;

export type CostScale = keyof typeof COST_SCALES;

const FREE: MoneyRange = [0, 0];
const OSS_NOTE = "Free and open source. Server costs are counted under Hosting.";

const COSTS: Record<string, CostEstimate> = {
  // Frontend
  nextjs: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: OSS_NOTE,
    sourceUrl: "https://nextjs.org",
    verified: "yes",
  },
  "react-vite": {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: OSS_NOTE,
    sourceUrl: "https://vite.dev",
    verified: "yes",
  },
  wordpress: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: "The software is free. Premium themes and plugins are optional extras. Hosting is counted under Hosting.",
    sourceUrl: "https://wordpress.org",
    verified: "yes",
  },
  flutter: {
    small: [8, 8],
    medium: [8, 8],
    large: [8, 8],
    note: "Framework is free. Store fees: Apple Developer Program $99/year (~$8/mo), Google Play $25 one-time.",
    sourceUrl: "https://developer.apple.com/support/enrollment/",
    verified: "yes",
  },
  "react-native": {
    small: [8, 8],
    medium: [8, 8],
    large: [8, 8],
    note: "Framework is free. Store fees: Apple Developer Program $99/year (~$8/mo), Google Play $25 one-time.",
    sourceUrl: "https://developer.apple.com/support/enrollment/",
    verified: "yes",
  },

  // Backend
  "nextjs-api": {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: "Part of Next.js. Runs on your hosting, so its cost is counted under Hosting.",
    sourceUrl: "https://nextjs.org",
    verified: "yes",
  },
  express: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: OSS_NOTE,
    sourceUrl: "https://expressjs.com",
    verified: "yes",
  },
  fastapi: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: OSS_NOTE,
    sourceUrl: "https://fastapi.tiangolo.com",
    verified: "yes",
  },
  laravel: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: OSS_NOTE,
    sourceUrl: "https://laravel.com",
    verified: "yes",
  },
  "firebase-functions": {
    small: FREE,
    medium: [0, 5],
    large: [5, 50],
    note: "Blaze plan required. First 2M invocations/month free, then $0.40 per million, plus compute time.",
    sourceUrl: "https://firebase.google.com/pricing",
    verified: "partly",
  },

  // Database
  postgresql: {
    small: [0, 15],
    medium: [15, 60],
    large: [60, 300],
    note: "$0 extra on a server you already run; managed hosting starts around $15/mo (DigitalOcean: $15.15 for 1 GB RAM).",
    sourceUrl: "https://www.digitalocean.com/pricing/managed-databases",
    verified: "partly",
  },
  neon: {
    small: FREE,
    medium: [15, 35],
    large: [100, 700],
    note: "Free plan: 100 compute-hours and 1 GB per project, sleeps when idle. Launch is pay-as-you-go ($0.106 per compute-hour); Neon's own examples: ~$15/mo light, ~$353–$701/mo heavy.",
    sourceUrl: "https://neon.com/pricing",
    verified: "yes",
  },
  mysql: {
    small: [0, 15],
    medium: [15, 60],
    large: [60, 300],
    note: "$0 extra on a server you already run; managed MySQL starts around $15/mo (DigitalOcean: $15.15 for 1 GB RAM).",
    sourceUrl: "https://www.digitalocean.com/pricing/managed-databases",
    verified: "partly",
  },
  mariadb: {
    small: [0, 15],
    medium: [15, 60],
    large: [60, 300],
    note: "Usually self-hosted on a VPS ($0 extra). Managed MySQL-compatible hosting starts around $15/mo.",
    sourceUrl: "https://mariadb.org",
    verified: "partly",
  },
  mongodb: {
    small: FREE,
    medium: [8, 30],
    large: [57, 200],
    note: "Atlas free cluster: 512 MB. Flex: $8–$30/mo. Dedicated M10 from $56.94/mo.",
    sourceUrl: "https://www.mongodb.com/pricing",
    verified: "yes",
  },
  firestore: {
    small: FREE,
    medium: [0, 25],
    large: [25, 300],
    note: "Free daily quota: 50K reads, 20K writes, 1 GB stored. Beyond that it's per operation; paid rates were not readable on the pricing page.",
    sourceUrl: "https://firebase.google.com/pricing",
    verified: "partly",
  },
  supabase: {
    small: FREE,
    medium: [25, 40],
    large: [85, 600],
    note: "Free: 500 MB database, 50K users, pauses after 1 week inactive. Pro from $25/mo (+$10–$110 for bigger compute). Team $599/mo.",
    sourceUrl: "https://supabase.com/pricing",
    verified: "yes",
    billingGroup: "supabase",
  },

  // Auth
  clerk: {
    small: FREE,
    medium: FREE,
    large: [25, 1025],
    note: "Free up to 50,000 monthly retained users. Pro $25/mo, then $0.02 per retained user above 50,000.",
    sourceUrl: "https://clerk.com/pricing",
    verified: "yes",
  },
  authjs: {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: "Free and open source; users live in your own database. The Better Auth team now maintains it and recommends Better Auth for new projects.",
    sourceUrl: "https://authjs.dev",
    verified: "yes",
  },
  "supabase-auth": {
    small: FREE,
    medium: FREE,
    large: [25, 25],
    note: "Free: 50,000 monthly users. Pro ($25/mo) includes 100,000, then $0.00325 each. Shares the Supabase plan with the database.",
    sourceUrl: "https://supabase.com/pricing",
    verified: "yes",
    billingGroup: "supabase",
  },
  "firebase-auth": {
    small: FREE,
    medium: FREE,
    large: [0, 300],
    note: "Free up to 50,000 monthly users; above that Google Cloud pricing applies (not verified). Phone login SMS is billed per message.",
    sourceUrl: "https://firebase.google.com/pricing",
    verified: "partly",
  },

  // Payments: no monthly fee, they take a cut of each sale.
  stripe: {
    small: FREE,
    medium: FREE,
    large: FREE,
    perTransaction:
      "India: 2% for Indian cards, 3% for international cards. US rates: see Stripe's US pricing page.",
    note: "No monthly or setup fee; Stripe charges per successful payment.",
    sourceUrl: "https://stripe.com/in/pricing",
    verified: "partly",
  },
  razorpay: {
    small: FREE,
    medium: FREE,
    large: FREE,
    perTransaction:
      "2% per domestic payment (+18% GST on the fee); up to 3% for international cards.",
    note: "No setup or annual fee; Razorpay charges per successful payment.",
    sourceUrl: "https://razorpay.com/pricing/",
    verified: "yes",
  },
  paypal: {
    small: FREE,
    medium: FREE,
    large: FREE,
    perTransaction:
      "US: 3.49% + $0.49 per PayPal Checkout payment; +1.5% for international payments.",
    note: "No monthly fee; PayPal charges per payment.",
    sourceUrl: "https://www.paypal.com/us/business/paypal-business-fees",
    verified: "yes",
  },

  // Storage
  s3: {
    small: [0, 3],
    medium: [5, 30],
    large: [50, 300],
    note: "Pay per GB stored and per GB downloaded (first 100 GB/month of downloads free). Exact rates were not readable on the pricing page: check the AWS calculator.",
    sourceUrl: "https://aws.amazon.com/s3/pricing/",
    verified: "no",
  },
  r2: {
    small: FREE,
    medium: [1, 5],
    large: [10, 40],
    note: "Free: 10 GB stored. Then $0.015/GB-month ($0.0185 for new accounts from Jan 2027). Downloads are always free.",
    sourceUrl: "https://developers.cloudflare.com/r2/pricing/",
    verified: "yes",
  },
  "firebase-storage": {
    small: [0, 1],
    medium: [1, 15],
    large: [15, 150],
    note: "Blaze plan required since Feb 3, 2026. Free: 5 GB stored and 100 GB downloaded per month; beyond that pay per GB.",
    sourceUrl: "https://firebase.google.com/pricing",
    verified: "partly",
  },

  // Email
  resend: {
    small: FREE,
    medium: [20, 20],
    large: [35, 90],
    note: "Free: 3,000 emails/month (100/day). Pro $20/mo for 50,000, $35/mo for 100,000. Scale from $90/mo.",
    sourceUrl: "https://resend.com/pricing",
    verified: "yes",
  },
  sendgrid: {
    small: [0, 20],
    medium: [20, 35],
    large: [35, 100],
    note: "Not verified: SendGrid's pricing page could not be read. Check current plans before quoting.",
    sourceUrl: "https://sendgrid.com",
    verified: "no",
  },

  // Cache / queues
  "upstash-redis": {
    small: FREE,
    medium: [0, 10],
    large: [10, 100],
    note: "Free: 500K commands/month, 250 MB. Pay-as-you-go $0.20 per 100K commands; fixed plans from $10/mo.",
    sourceUrl: "https://upstash.com/pricing/redis",
    verified: "yes",
  },

  // Analytics
  posthog: {
    small: FREE,
    medium: [0, 50],
    large: [50, 500],
    note: "Free every month: 1M events, 5,000 session replays, 1M feature-flag requests. Then pay per use (e.g. $0.00005 per event).",
    sourceUrl: "https://posthog.com/pricing",
    verified: "yes",
  },
  "google-analytics": {
    small: FREE,
    medium: FREE,
    large: FREE,
    note: "GA4 standard is free. The enterprise version (GA4 360) is priced through sales.",
    sourceUrl: "https://marketingplatform.google.com/about/analytics/",
    verified: "yes",
  },

  // Hosting
  vercel: {
    small: FREE,
    medium: [20, 20],
    large: [20, 150],
    note: "Hobby is free (cron once a day, 5-minute functions). Pro is $20/mo per developer and includes $20 of usage; extra traffic is pay-as-you-go. Check Vercel's terms for commercial use on Hobby.",
    sourceUrl: "https://vercel.com/pricing",
    verified: "yes",
  },
  aws: {
    small: [5, 12],
    medium: [12, 80],
    large: [80, 500],
    note: "Lightsail servers: $5/mo (0.5 GB) or $12/mo (2 GB). Larger setups vary a lot; these ranges are rough.",
    sourceUrl: "https://aws.amazon.com/lightsail/pricing/",
    verified: "partly",
  },
  digitalocean: {
    small: [4, 12],
    medium: [24, 60],
    large: [60, 300],
    note: "Droplets from $4/mo (512 MB); 4 GB Droplet $24/mo. App Platform containers from $5/mo.",
    sourceUrl: "https://www.digitalocean.com/pricing/droplets",
    verified: "partly",
  },
  "hostinger-vps": {
    small: [6, 12],
    medium: [9, 15],
    large: [13, 50],
    note: "KVM 1 (4 GB): $6.49/mo intro, renews $11.99. KVM 2 (8 GB): $8.79 → $14.99. KVM 8: $25.99 → $49.99. Paid upfront.",
    sourceUrl: "https://www.hostinger.com/vps-hosting",
    verified: "yes",
  },
};

/** The catalog with costs merged in. Fails loudly at build time if an option has no cost. */
export const CATALOG: CatalogOption[] = OPTIONS.map((option) => {
  const cost = COSTS[option.id];
  if (!cost) throw new Error(`catalog.ts: no cost estimate for "${option.id}"`);
  return { ...option, cost };
});

/** "$0", "$20/mo", "$15–$35/mo" */
export function formatRange([min, max]: MoneyRange): string {
  const fmt = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
  if (max === 0) return "$0";
  return min === max ? `${fmt(min)}/mo` : `${fmt(min)}–${fmt(max)}/mo`;
}

export const OPTION_BY_ID: Record<string, CatalogOption> = Object.fromEntries(
  CATALOG.map((o) => [o.id, o]),
);

export function optionsForCategory(category: CategoryId): CatalogOption[] {
  return CATALOG.filter((o) => o.category === category);
}

/** What you gain and lose when swapping one option for another. */
export function diffCapabilities(
  from: CatalogOption | undefined,
  to: CatalogOption,
): { gained: Capability[]; lost: Capability[] } {
  const before = new Set(from?.capabilities ?? []);
  const after = new Set(to.capabilities);
  return {
    gained: to.capabilities.filter((c) => !before.has(c)),
    lost: (from?.capabilities ?? []).filter((c) => !after.has(c)),
  };
}

/**
 * "+relational joins, +SQL reports, −realtime sync built in".
 * Shows up to 3 gains and 2 losses, so losses are never hidden behind a long list of gains.
 * Each option lists its most distinctive capabilities first, so those are the ones shown.
 */
export function describeSwap(from: CatalogOption | undefined, to: CatalogOption): string {
  const { gained, lost } = diffCapabilities(from, to);
  const shown = [
    ...gained.slice(0, 3).map((c) => `+${CAPABILITY_LABELS[c]}`),
    ...lost.slice(0, 2).map((c) => `−${CAPABILITY_LABELS[c]}`),
  ];
  if (shown.length === 0) return "Same capabilities, different tool.";
  const hidden = gained.length + lost.length - shown.length;
  return hidden > 0 ? `${shown.join(", ")} (+${hidden} more)` : shown.join(", ");
}
