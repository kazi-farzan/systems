import { CATEGORY_BY_ID } from "@/data/categories";
import type { CatalogOption } from "@/data/catalog";
import { pick, type StarterInput } from "./types";

type EnvVar = {
  /** Name WITHOUT the frontend prefix (e.g. CLERK_PUBLISHABLE_KEY). */
  name: string;
  value: string;
  /** Short hint shown above the line. */
  hint?: string;
  /** Safe to ship to the browser/app: gets NEXT_PUBLIC_ / VITE_ / EXPO_PUBLIC_. */
  public?: boolean;
};

/** Local dev credentials: they match docker-compose.yml. Not secrets. */
const LOCAL = "app:app_dev_password@localhost";

const FIREBASE_CLIENT: EnvVar[] = [
  {
    name: "FIREBASE_API_KEY",
    value: "AIza...",
    public: true,
    hint: "Firebase console → Project settings → Your apps",
  },
  { name: "FIREBASE_AUTH_DOMAIN", value: "your-project.firebaseapp.com", public: true },
  { name: "FIREBASE_PROJECT_ID", value: "your-project", public: true },
  { name: "FIREBASE_STORAGE_BUCKET", value: "your-project.firebasestorage.app", public: true },
  { name: "FIREBASE_MESSAGING_SENDER_ID", value: "123456789012", public: true },
  { name: "FIREBASE_APP_ID", value: "1:123456789012:web:abc123", public: true },
];
const FIREBASE_ADMIN: EnvVar[] = [
  {
    name: "FIREBASE_ADMIN_CLIENT_EMAIL",
    value: "firebase-adminsdk-xxxxx@your-project.iam.gserviceaccount.com",
    hint: "Server only (Admin SDK): Project settings → Service accounts → Generate new private key",
  },
  {
    name: "FIREBASE_ADMIN_PRIVATE_KEY",
    value: "-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n",
  },
];
const SUPABASE_CLIENT: EnvVar[] = [
  {
    name: "SUPABASE_URL",
    value: "https://your-project.supabase.co",
    public: true,
    hint: "Supabase dashboard → Project Settings → API Keys",
  },
  { name: "SUPABASE_PUBLISHABLE_KEY", value: "sb_publishable_...", public: true },
];

function varsFor(option: CatalogOption, input: StarterInput): EnvVar[] {
  // Laravel reads the database URL from DB_URL; most other stacks use DATABASE_URL.
  const dbVar = pick(input, "backend")?.id === "laravel" ? "DB_URL" : "DATABASE_URL";
  switch (option.id) {
    // ── Databases ──
    case "postgresql":
      return [
        {
          name: dbVar,
          value: `postgresql://${LOCAL}:5432/app`,
          hint: "Local Postgres from docker-compose.yml. In production, use your host's connection string.",
        },
      ];
    case "neon":
      return [
        {
          name: dbVar,
          value:
            "postgresql://USER:PASSWORD@ep-example-123456-pooler.REGION.aws.neon.tech/neondb?sslmode=require",
          hint: "Neon console → Connect. The -pooler host shares connections between serverless functions.",
        },
      ];
    case "mysql":
    case "mariadb":
      return [
        {
          name: dbVar,
          value: `mysql://${LOCAL}:3306/app`,
          hint: "Local database from docker-compose.yml. In production, use your host's connection string.",
        },
      ];
    case "mongodb":
      return [
        {
          name: "MONGODB_URI",
          value: `mongodb://${LOCAL}:27017/app?authSource=admin`,
          hint: "Local MongoDB from docker-compose.yml. Atlas looks like mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/app",
        },
      ];
    case "supabase":
      return [
        ...SUPABASE_CLIENT,
        {
          name: "SUPABASE_SECRET_KEY",
          value: "sb_secret_...",
          hint: "Server only: bypasses Row Level Security",
        },
        {
          name: dbVar,
          value:
            "postgresql://postgres.your-project:PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres",
          hint: "Only if you also query Postgres directly (e.g. with Drizzle): Connect → Transaction pooler",
        },
      ];
    case "firestore":
      return [...FIREBASE_CLIENT, ...FIREBASE_ADMIN];

    // ── Backends ──
    case "express":
      return [{ name: "PORT", value: "4000", hint: "The port the API listens on" }];
    case "fastapi":
      return [
        {
          name: "CORS_ORIGINS",
          value: "http://localhost:3000",
          hint: "Which frontends may call this API (comma-separated)",
        },
      ];
    case "laravel":
      return [
        { name: "APP_KEY", value: "", hint: "Fill in with: php artisan key:generate" },
        { name: "APP_URL", value: "http://localhost:8000" },
      ];

    // ── Auth ──
    case "clerk":
      return [
        {
          name: "CLERK_PUBLISHABLE_KEY",
          value: "pk_test_...",
          public: true,
          hint: "Clerk dashboard → API keys",
        },
        { name: "CLERK_SECRET_KEY", value: "sk_test_..." },
      ];
    case "authjs":
      return [
        { name: "AUTH_SECRET", value: "", hint: "Fill in with: npx auth secret" },
        {
          name: "AUTH_GITHUB_ID",
          value: "",
          hint: "One ID/secret pair per login provider (GitHub shown): AUTH_<PROVIDER>_ID / _SECRET",
        },
        { name: "AUTH_GITHUB_SECRET", value: "" },
      ];
    case "supabase-auth":
      return SUPABASE_CLIENT;
    case "firebase-auth":
      return [...FIREBASE_CLIENT, ...FIREBASE_ADMIN];

    // ── Payments ──
    case "stripe":
      return [
        {
          name: "STRIPE_PUBLISHABLE_KEY",
          value: "pk_test_...",
          public: true,
          hint: "Stripe dashboard → Developers → API keys (test mode)",
        },
        { name: "STRIPE_SECRET_KEY", value: "sk_test_..." },
        {
          name: "STRIPE_WEBHOOK_SECRET",
          value: "whsec_...",
          hint: "From the webhook endpoint (or `stripe listen` locally)",
        },
      ];
    case "razorpay":
      return [
        {
          name: "RAZORPAY_KEY_ID",
          value: "rzp_test_...",
          hint: "Razorpay dashboard → Account & Settings → API keys (test mode)",
        },
        { name: "RAZORPAY_KEY_SECRET", value: "" },
        {
          name: "RAZORPAY_WEBHOOK_SECRET",
          value: "",
          hint: "You choose this when adding the webhook",
        },
        {
          name: "RAZORPAY_KEY_ID",
          value: "rzp_test_...",
          public: true,
          hint: "Same key id again, for the checkout popup in the browser",
        },
      ];
    case "paypal":
      return [
        {
          name: "PAYPAL_CLIENT_ID",
          value: "",
          public: true,
          hint: "PayPal developer dashboard → Apps & Credentials (Sandbox)",
        },
        { name: "PAYPAL_CLIENT_SECRET", value: "" },
        {
          name: "PAYPAL_API_BASE",
          value: "https://api-m.sandbox.paypal.com",
          hint: "Live: https://api-m.paypal.com",
        },
      ];

    // ── Storage ──
    case "s3":
      return [
        { name: "AWS_REGION", value: "ap-south-1" },
        {
          name: "AWS_ACCESS_KEY_ID",
          value: "",
          hint: "An IAM user that can only touch this one bucket",
        },
        { name: "AWS_SECRET_ACCESS_KEY", value: "" },
        { name: "S3_BUCKET", value: "your-bucket" },
      ];
    case "r2":
      return [
        { name: "R2_ACCOUNT_ID", value: "", hint: "Cloudflare dashboard → R2 → Manage API tokens" },
        { name: "R2_ACCESS_KEY_ID", value: "" },
        { name: "R2_SECRET_ACCESS_KEY", value: "" },
        { name: "R2_BUCKET", value: "your-bucket" },
        {
          name: "R2_PUBLIC_URL",
          value: "https://files.yourdomain.com",
          hint: "Custom domain or r2.dev URL for public files",
        },
      ];
    case "firebase-storage":
      return FIREBASE_CLIENT;

    // ── Email ──
    case "resend":
      return [
        {
          name: "RESEND_API_KEY",
          value: "re_...",
          hint: "Resend dashboard → API Keys. Verify your domain first.",
        },
        { name: "EMAIL_FROM", value: '"Your App <hello@yourdomain.com>"' },
      ];
    case "sendgrid":
      return [
        { name: "SENDGRID_API_KEY", value: "SG....", hint: "SendGrid → Settings → API Keys" },
        { name: "EMAIL_FROM", value: '"Your App <hello@yourdomain.com>"' },
      ];

    // ── Cache / queue ──
    case "upstash-redis":
      return [
        {
          name: "UPSTASH_REDIS_REST_URL",
          value: "https://your-db.upstash.io",
          hint: "Upstash console → your database → REST API",
        },
        { name: "UPSTASH_REDIS_REST_TOKEN", value: "" },
      ];

    // ── Analytics ──
    case "posthog":
      return [
        {
          name: "POSTHOG_PROJECT_TOKEN",
          value: "phc_...",
          public: true,
          hint: "PostHog → Project settings",
        },
        {
          name: "POSTHOG_HOST",
          value: "https://us.i.posthog.com",
          public: true,
          hint: "EU cloud: https://eu.i.posthog.com",
        },
      ];
    case "google-analytics":
      return [
        {
          name: "GA_MEASUREMENT_ID",
          value: "G-XXXXXXXXXX",
          public: true,
          hint: "GA4 → Admin → Data streams",
        },
      ];

    // ── Hosting ──
    case "vercel":
      return [
        {
          name: "CRON_SECRET",
          value: "",
          hint: "Only if you use Vercel Cron: any long random string. Vercel sends it so outsiders can't trigger your jobs.",
        },
      ];
    default:
      return [];
  }
}

/** Extra notes for options that need no variables of their own. */
const NO_VARS_NOTE: Record<string, string> = {
  "nextjs-api": "No extra variables: it runs inside the Next.js app.",
  "firebase-functions":
    "Functions use the project's own credentials. Put their settings in functions/.env.",
  aws: "Set the same variables in your server's environment, or in AWS Systems Manager Parameter Store.",
  digitalocean:
    "App Platform: Settings → Environment Variables. Droplet: a .env file on the server (never in git).",
  "hostinger-vps": "Put a .env file on the server (never in git), readable only by the app's user.",
};

function publicPrefix(frontendId: string | undefined): string {
  switch (frontendId) {
    case "nextjs":
      return "NEXT_PUBLIC_";
    case "react-vite":
      return "VITE_";
    case "react-native":
      return "EXPO_PUBLIC_";
    default:
      return "";
  }
}

export function envExample(input: StarterInput): string {
  const frontend = pick(input, "frontend");
  const prefix = publicPrefix(frontend?.id);
  const seen = new Set<string>();

  const out: string[] = [
    "# .env.example: every setting this system needs, with placeholder values.",
    "# Generated by System Map Builder.",
    "#",
    "# 1. Copy this file to .env.local (Next.js) or .env (most other stacks).",
    "# 2. Fill in the real values. The real file stays OUT of git; this example goes IN.",
  ];
  if (prefix) {
    const where = frontend?.id === "react-native" ? "built into the app" : "sent to the browser";
    out.push(
      `# Names starting with ${prefix} are ${where}, where anyone can read them,`,
      "# so only public keys get that prefix.",
      "# Everything else stays on the server.",
    );
  } else if (frontend && ["flutter", "wordpress"].includes(frontend.id)) {
    out.push(
      `# ${frontend.name} doesn't read this file in the app itself: put the public values in its own config,`,
      "# and keep secret ones on the server.",
    );
  }
  out.push("");

  // Group by category, in the order of the parts bin.
  for (const option of input.options) {
    const vars = varsFor(option, input);
    const lines: string[] = [];
    for (const v of vars) {
      const name = (v.public ? prefix : "") + v.name;
      if (seen.has(name)) continue;
      seen.add(name);
      if (v.hint) lines.push(`# ${v.hint}`);
      lines.push(`${name}=${v.value}`);
    }
    const header = `# ── ${CATEGORY_BY_ID[option.category].label}: ${option.name} ──`;
    if (lines.length > 0) {
      out.push(header, ...lines, "");
    } else if (vars.length > 0) {
      out.push(header, "# Uses the variables above.", "");
    } else if (NO_VARS_NOTE[option.id]) {
      out.push(header, `# ${NO_VARS_NOTE[option.id]}`, "");
    }
  }
  return out.join("\n");
}
