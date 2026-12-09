# Project brief: System Map Builder (systems.farzankazi.com)

You (Claude Code) are building this project with Farzan, who owns it. **Read this whole file before doing anything.** It is the source of truth for scope, stack, design and the order of work.

---

## 0. How to work with me (read first)

I am **new to backend and system design**. I want to learn while we build, not just receive code.

- **Teach as you go.** Before each phase, explain in plain language what we're about to build and why. After each phase, give a short "what you just learned" recap (3–5 bullets) and define any new terms (e.g. API route, schema, migration, environment variable, ORM, seed data).
- **Work in phases, one at a time** (section 9). At the end of each phase: run it, tell me exactly what to open or click to see it working, then **stop and wait for my OK** before starting the next phase.
- **Explain every terminal command** in one line before you run it. Ask before installing anything globally or creating accounts.
- **Small, clear git commits** at the end of each phase, with plain-English messages.
- **Never commit secrets.** Database URLs etc. live in `.env.local` (git-ignored). Keep a `.env.example` with placeholder values.
- **Free tiers only.** This is a personal portfolio project. If something would cost money, stop and tell me.
- If anything in this brief is unclear or seems wrong, ask me instead of guessing.
- Use the **latest stable versions** of every library and check their current docs when unsure. Don't rely on memory for APIs that change often (Next.js, React Flow, Drizzle).

---

## 1. What we're building and why

A portfolio web app that shows I can **design and set up backends for clients**. It has two parts:

1. **System Map Builder:** a drag-and-drop canvas for sketching a client's system: frontend, backend, database, auth, payments, storage and so on. Each block sits in a **slot** (e.g. "Database"), and I can swap what fills it (Firebase → MariaDB → PostgreSQL). On every swap, the app shows tradeoffs, compatibility warnings, a rough monthly cost, and generated starter files. I'll use it while sitting with a dev or client: "no, not Firebase, use MariaDB… no, Postgres."
2. **Live Demos:** four real, working dashboards connected to a real Postgres database, so visitors can see I can actually build the backend, not just draw it.

It will be hosted on **Vercel** at **systems.farzankazi.com** and linked from my main site (farzankazi.com, on WordPress).

**Audience:** potential clients and developers viewing my portfolio, plus me running live sessions.

---

## 2. Tech stack (already decided)

| Piece | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Frontend and backend (API routes / server actions) in one project; made by Vercel |
| Canvas | **React Flow** (`@xyflow/react`) | Node-and-edge canvas with drag and drop built in |
| Database | **Neon Postgres** (free plan) | Real Postgres. Scales to zero and wakes on request, so the demo never stays paused (unlike Supabase's free plan) |
| DB access | **Drizzle ORM** + `@neondatabase/serverless` driver | Tables defined in TypeScript; migrations; works well on serverless |
| Styling | **Tailwind CSS** with Memphis design tokens as CSS variables | See section 3 |
| Charts | **Recharts** | Simple React charts for the dashboards |
| Validation | **Zod** | Validate all user input on the server |
| Hosting | **Vercel** (Hobby/free) | Plus Vercel Cron for the daily demo reset |

No user accounts or logins anywhere. The builder saves to the browser; the demos are public sandboxes.

---

## 3. Design system: Memphis

Taken from my stylebook (stylebook.farzankazi.com/styles/memphis). Put these in one place (CSS variables + Tailwind theme) and use them everywhere.

**Colors**
- Background `#fff8ef` (warm white) · Surface `#ffffff`
- Text `#1b1b1b` · Muted text `#444444`
- Accent `#845ec2` (purple); text on accent is `#ffffff`
- Supporting: teal `#00c2a8`, yellow `#ffc75f`, pink `#ff6f91`

**Typography:** Rubik (via `next/font/google`), fallback `system-ui, sans-serif`
- Body 14px / line-height 1.5 · Card title 19px weight 800 with a wavy pink underline (`#ff6f91`, 2px, 6px offset, 8px bottom padding)
- Big numbers 40px / 800 · Logo 22px / 800, rotated −3°, first letter pink · Nav links weight 500

**Shapes and borders**
- Cards: square corners, `3px solid #1b1b1b`, padding 20px
- Buttons: pill (`border-radius: 999px`), 3px black border, 14px / 800, padding 10px 18px. Ghost variant has a yellow background. Hover: rotate −3° and scale 1.04
- Inputs and progress bars: radius 0, 3px border
- Badges: 2px border, slight rotations (−4°, 3°, 0°)

**Shadows:** hard offset, no blur: `8px 8px 0 #00c2a8` by default. Variants: pink, purple, black.

**Patterns**
- Page and canvas background: dot grid, `radial-gradient(#1b1b1b 1.4px, transparent 1.6px)` at `22px 22px`
- Progress fill: 45° pink/white stripes, 6px bands

**Decorations** (use sparingly, landing page and empty states only): yellow triangle, pink circle with black border, purple zigzag squiggle.

**Rules**
- Keep text sizes conventional; let shape and color carry the chaos.
- Rotate only small items (badges, buttons on hover), never whole cards or canvas nodes.
- Keep an underlying regular grid.
- **Each hue has one role.** In this app, block categories map to colors:
  - Frontend → purple
  - Backend → yellow
  - Database → teal
  - Auth → pink
  - Services (payments, email, storage, etc.) → white with black shadow
  - Hosting → yellow with purple shadow
- Text always sits on solid fills, never on patterns.
- Check color contrast meets WCAG AA. Every icon-only button needs an `aria-label`.

---

## 4. Part 1: the System Map Builder (`/builder`)

### Layout
- **Left sidebar, "Parts bin":** tech options grouped by category, draggable onto the canvas.
- **Center:** the React Flow canvas with a dot-grid background. Nodes are Memphis cards colored by category. Edges show connections (e.g. Frontend → API → Database).
- **Right panel, "Inspector":** opens when a node is selected. Tabs: **Tradeoffs**, **Warnings**, **Cost**, **Starter files**.
- **Top bar:** preset picker, Save, Load, Export (.json), Import (.json), Reset, and a "See it live →" link when the loaded preset has a live demo.

### Slots and swapping (the core interaction)
- Each node is a **slot** with a category (e.g. Database) and a chosen option (e.g. Firebase Firestore).
- **Dragging a Database option from the parts bin onto an existing Database node swaps it.** It doesn't add a second node. Highlight valid drop targets while dragging.
- Each node also has a small dropdown for swapping without dragging.
- Dropping onto empty canvas adds a new node.
- A swap should feel like a moment: a quick wiggle animation (respect `prefers-reduced-motion`), and a toast summarizing what changed (e.g. "Firestore → PostgreSQL: +relational joins, +SQL reports, −realtime sync built in").
- Keep a **swap history** list ("Firebase → MariaDB → PostgreSQL") so I can talk through the decision trail with a client. Add undo/redo.

### The catalog (data, not hardcoded UI)
Put all tech options in a typed data file (e.g. `src/data/catalog.ts`) so adding an option means adding data, not code. Each option has:

```ts
{
  id: "postgresql",
  name: "PostgreSQL",
  category: "database",
  summary: "one plain-language sentence a client can understand",
  pros: string[],
  cons: string[],
  goodFor: string[],
  capabilities: string[],   // e.g. "relational", "sql", "realtime", "serverless-friendly", "self-hosted"
  cost: { small: string, medium: string, large: string }, // rough ranges, e.g. "$0", "$19–$69/mo"
  learnMoreUrl: string,
}
```

Starting options (add more if they make sense):
- **Frontend:** Next.js, React (Vite), WordPress, Flutter (mobile), React Native
- **Backend:** Next.js API routes, Node.js + Express, Python FastAPI, Laravel (PHP), Firebase Cloud Functions
- **Database:** PostgreSQL, MySQL, MariaDB, MongoDB, Firebase Firestore, Supabase (Postgres)
- **Auth:** Clerk, Auth.js, Supabase Auth, Firebase Auth
- **Payments:** Stripe, Razorpay, PayPal
- **Storage:** AWS S3, Cloudflare R2, Firebase Storage
- **Email:** Resend, SendGrid
- **Cache / queues:** Redis (Upstash)
- **Analytics:** PostHog, Google Analytics
- **Hosting:** Vercel, AWS, DigitalOcean, Hostinger VPS

**Cost honesty:** the cost figures are rough estimates. Store them in the catalog only, show a visible "rough estimate, last checked <date>" note in the Cost tab, and look up current pricing pages when filling them in. Don't invent precise numbers. The Cost tab sums the whole map at small, medium and large scale.

### Compatibility rules engine
A separate data file (e.g. `src/data/rules.ts`) of rules evaluated against the whole map. Each rule has a severity (`info` / `warn` / `bad`), a plain-language message, and a suggested fix. Examples to start with:
- A preset that needs heavy relational reporting + a NoSQL database (Firestore, MongoDB) → warn: "Reports that join orders, customers and products are harder in NoSQL."
- Serverless hosting (Vercel) + a traditional MySQL/MariaDB/Postgres server without pooling → warn about connection limits; suggest a pooler or a serverless driver.
- Firebase Auth + non-Firebase database → info: "works, but you manage user IDs across two systems."
- Long-running background jobs + Vercel only → warn; suggest a queue/worker.
- Razorpay → info: best fit for Indian customers; suggest Stripe for international.
- Missing slot (e.g. an e-commerce map with no Payments node) → warn.

Show the warning count as a badge on affected nodes and in the Warnings tab.

### Starter files generator
From the current map + preset entities, generate copyable/downloadable files:
- **Database schema** in the right dialect: Postgres SQL, MySQL/MariaDB SQL, or for Firestore/MongoDB a collection-structure JSON with example documents
- `.env.example` listing the env vars the chosen services need
- A suggested **folder structure** for the chosen frontend/backend
- `docker-compose.yml` for a local database when the choice is self-hostable

Use templates. This is generated text, not AI. Show it in a code viewer with Copy and Download buttons.

### Presets (4)
Each preset defines nodes, positions, edges, its **entities** (used by the schema generator), what it "needs" (e.g. `relational-reports`, `payments`, `realtime`), and the matching live demo link.
1. **E-commerce store:** Next.js, Next.js API, PostgreSQL, Clerk, Stripe, S3/R2, Resend, Vercel. Entities: products, customers, orders, order_items.
2. **Booking / appointments:** clinic or salon. Entities: services, staff, customers, bookings, with email reminders.
3. **SaaS analytics dashboard:** Entities: accounts, users, events, subscriptions, daily_metrics.
4. **Agency CRM:** for a marketing agency. Entities: clients, contacts, leads (pipeline stages), campaigns, campaign_metrics.

Preset positions should be tidy and readable. Add a "Tidy layout" button (dagre or elkjs auto-layout).

### Saving
- Save maps to **localStorage** (multiple named maps, with a list to load or delete them).
- Export/import as `.json`, validated with Zod on import.
- Explain the limits in the UI: maps live in this browser only, and clearing browser data deletes them.

---

## 5. Part 2: Live Demos (`/demo` and `/demo/[name]`)

Four real dashboards on **one Neon database**, each in its own **Postgres schema**: `shop`, `booking`, `saas`, `crm`.

Each demo has:
- Stat tiles (big Memphis numbers), 1–2 Recharts charts, and a data table with search, sort and pagination
- **Create / edit / delete** forms (server actions or API routes, validated with Zod on the server)
- A **"How this works"** panel showing that demo's system map (link to open it in the builder) and the actual table definitions. This is the bridge between Part 1 and Part 2.
- A **"Reset demo data"** button

Per demo:
- **Booking** (build first): week/day view of bookings, add/cancel/reschedule, prevent double-booking the same staff slot (enforce it in the database, and explain how), stats: bookings this week, busiest staff, cancellation rate.
- **Shop:** products, orders with status flow (pending → paid → shipped), revenue chart, low-stock alert.
- **SaaS:** signups chart, active users, MRR from subscriptions, plan breakdown.
- **CRM:** kanban of leads by stage (drag to change stage), campaign performance chart.

### Protecting a public demo
- **Seed scripts** per schema with realistic fake data (use `@faker-js/faker`, Indian and international names, INR and USD).
- **Reset:** a server endpoint that truncates and reseeds one schema. A **Vercel Cron** job (`vercel.json`) calls it once a day for all four, protected by a `CRON_SECRET` env var.
- **Guardrails:** cap rows per table (e.g. refuse inserts past 500 rows with a friendly message), limit text field lengths, basic rate limiting per IP (simple in-memory or a DB-backed counter is fine; no paid service).
- Never expose the database URL to the browser. All DB access is server-side.

### Database workflow
- Drizzle schema files per demo; generate and run **migrations** with drizzle-kit. Explain what a migration is the first time.
- npm scripts: `db:generate`, `db:migrate`, `db:seed`, `db:reset`.

---

## 6. Other pages

- **`/`, landing:** Memphis hero ("I design and build the systems behind your app"), what the builder does, cards for the 4 demos, a CTA back to farzankazi.com. Decorations allowed here.
- **`/about`, "How this site is built":** this project's own system map rendered with the builder components (dogfooding), and a short stack explanation.
- Shared header with the Memphis logo ("Systems" with a pink S) and nav: Builder, Demos, About, farzankazi.com ↗.
- **Mobile:** the demos and landing must work on phones. The builder can show a friendly "best on a laptop" notice on small screens but must still load presets read-only.
- SEO basics: titles, descriptions, Open Graph image.

---

## 7. Project structure (suggested)

```
src/
  app/
    page.tsx                 # landing
    builder/page.tsx
    demo/page.tsx
    demo/[name]/page.tsx
    about/page.tsx
    api/demo/[name]/reset/route.ts
    api/cron/reset/route.ts
  components/
    ui/                      # Memphis primitives: Button, Card, Badge, Input, Tabs, Toast
    builder/                 # Canvas, PartsBin, Inspector, nodes, edges
    demo/                    # StatTile, DataTable, charts, forms
  data/
    catalog.ts
    rules.ts
    presets/                 # one file per preset
  lib/
    rules-engine.ts
    generators/              # sql-postgres, sql-mysql, nosql-json, env, folders, docker
    storage.ts               # localStorage helpers
  db/
    index.ts                 # Neon + Drizzle client
    schema/                  # shop.ts, booking.ts, saas.ts, crm.ts
    seed/
drizzle/                     # migrations
```

---

## 8. Deployment

- GitHub repo under my account **kazi-farzan** (suggested name: `systems`). Walk me through creating it and pushing.
- Import into **Vercel** (I already have an account).
- Create the **Neon** database through Vercel's Storage / Marketplace integration if available, so `DATABASE_URL` is added to the project automatically. Otherwise guide me through signing up at neon.com and adding the env var. Check the current Vercel docs for the exact flow.
- Run migrations and seeds against production.
- **Custom domain `systems.farzankazi.com`:** add it in Vercel → Project → Domains. Vercel will show a DNS record (usually a **CNAME** for `systems`). My DNS is managed in **WordPress.com**, so walk me through adding that record in WordPress.com's DNS settings for farzankazi.com, using the exact value Vercel shows. Explain what a CNAME is and that DNS can take a while to update.
- Add `CRON_SECRET` and confirm the daily cron appears in Vercel.

---

## 9. Phases (stop for my OK after each)

0. **Setup check:** confirm Node.js (LTS) and git are installed (guide me through installing them if not). Create the Next.js + TypeScript + Tailwind project, ESLint, Prettier. Explain the folder structure.
1. **Design system:** Memphis tokens, Rubik, UI primitives (Button, Card, Badge, Input, Tabs, Toast), shared layout/header, and a `/styleguide` page showing every primitive.
2. **Builder canvas:** React Flow canvas, custom Memphis nodes per category, parts bin with drag to add, edges, delete, pan/zoom, minimap.
3. **Catalog + swapping:** catalog data, drop-to-swap onto a slot, node dropdown swap, swap toast, swap history, undo/redo, Inspector with Tradeoffs tab.
4. **Rules + cost:** rules engine, Warnings tab, node badges, Cost tab with totals and the estimate note.
5. **Presets + saving:** the 4 presets, tidy layout, localStorage save/load/delete, JSON export/import.
6. **Starter files:** generators and the Starter files tab.
7. **Database + Booking demo:** Neon + Drizzle setup, booking schema, migrations, seed, the full Booking dashboard, reset endpoint, guardrails. (Pause here so I can create the Neon database.)
8. **Shop, SaaS, CRM demos:** reuse the Booking patterns.
9. **Landing, About, demo index, mobile, SEO.**
10. **Deploy:** GitHub, Vercel, Neon production, cron, custom domain.
11. **Polish + README:** a README written for clients and devs (what it is, stack, how to run locally, screenshots), accessibility pass, Lighthouse check.

---

## 10. Definition of done

- systems.farzankazi.com loads over HTTPS.
- I can load any preset, swap blocks by drag and drop, and see tradeoffs, warnings, costs and starter files update.
- Maps save and reload in the browser, and export/import works.
- All four demos read and write real data, survive a reset, and reset themselves daily.
- Nothing costs money, and no secrets are in the repo.
- I can explain how the whole thing works, because you taught me as we went.
