import type { Metadata } from "next";
import { MapPreview, type PreviewMap } from "@/components/builder/MapPreview";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "How this site is built",
  description:
    "This site's own system map, drawn with the builder, and the stack behind it: Next.js, Neon Postgres, Drizzle, Tailwind, Recharts and Vercel, all on free tiers.",
};

/** This site, described the same way as a builder preset. */
const THIS_SITE: PreviewMap = {
  blocks: [
    { key: "fe", category: "frontend", optionId: "nextjs" },
    { key: "api", category: "backend", optionId: "nextjs-api" },
    { key: "db", category: "database", optionId: "neon" },
    { key: "host", category: "hosting", optionId: "vercel" },
  ],
  connections: [
    ["fe", "api"],
    ["fe", "host"],
    ["api", "db"],
  ],
  needs: ["relational-reports"],
};

const STACK = [
  {
    name: "Next.js (App Router)",
    role: "Pages and the backend in one project",
    detail:
      "Server Components read the database while the page renders; Server Actions handle every form. No separate API server to run.",
  },
  {
    name: "React Flow",
    role: "The builder's canvas",
    detail:
      "Dragging, connecting, panning and zooming. The map above uses the very same block component, in view-only mode.",
  },
  {
    name: "Neon Postgres",
    role: "The demos' database",
    detail:
      "Real Postgres that sleeps when idle and wakes on the next request, so the free plan is enough. One database, one schema per demo.",
  },
  {
    name: "Drizzle ORM",
    role: "Tables as TypeScript",
    detail:
      "Table definitions live in code; drizzle-kit turns changes into SQL migration files that are applied in order.",
  },
  {
    name: "Zod",
    role: "Checking input",
    detail:
      "Every form is validated again on the server, with friendly messages. The browser is never trusted.",
  },
  {
    name: "Tailwind CSS",
    role: "The Memphis look",
    detail: "Colours, borders and hard shadows are design tokens in one CSS file, used everywhere.",
  },
  {
    name: "Recharts",
    role: "Dashboard charts",
    detail: "Each chart also has a hidden data table, so screen reader users get the same numbers.",
  },
  {
    name: "Vercel",
    role: "Hosting and the daily reset",
    detail:
      "Deploys on every push to GitHub. A scheduled job (Vercel Cron) refills the demo data once a day.",
  },
];

const FLOW = [
  "You drop a lead card in the “Proposal” column of the CRM demo.",
  "The card moves at once in your browser (an optimistic update).",
  "Your browser calls a Server Action: a function that runs on Vercel, not on your device.",
  "The action checks the input with Zod and counts your changes against the rate limit.",
  "Drizzle sends one UPDATE to Neon. Postgres checks its own rules (only real stages are allowed).",
  "The page's data is refreshed from the database. If anything failed, the card slides back.",
];

export default function AboutPage() {
  return (
    <Container className="flex flex-col gap-10">
      <Card shadow="purple" as="header" className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Badge color="yellow" tilt="left">
            About
          </Badge>
          <Badge color="white">Built on free tiers</Badge>
        </div>
        <h1 className="text-big leading-tight font-extrabold">How this site is built</h1>
        <p className="max-w-prose">
          A site about planning systems should be able to show its own. Here it is, drawn with the
          builder&apos;s own components, followed by what each piece does.
        </p>
      </Card>

      <section aria-labelledby="map-title" className="flex flex-col gap-4">
        <Card shadow="teal" className="flex flex-col gap-3">
          <CardTitle id="map-title" className="self-start">
            This site&apos;s system map
          </CardTitle>
          <p>
            Four blocks. Visitors load pages from Vercel; Next.js renders them and runs the server
            code; that code is the only thing that talks to the Neon database. Drag to pan, or use
            the + and − buttons to zoom.
          </p>
          <MapPreview
            map={THIS_SITE}
            label="System map of this site: a Next.js frontend connected to Next.js server code and to Vercel hosting; the server code connected to a Neon Postgres database."
          />
          <p className="text-muted">
            Badges on a block are the builder&apos;s own rules speaking, the same ones you see when
            you sketch a map yourself. Serverless functions can open many database connections at
            once, which is why the demos connect through Neon&apos;s pooled address.
          </p>
        </Card>
      </section>

      <section aria-labelledby="stack-title" className="flex flex-col gap-4">
        <Card shadow="none" className="self-start">
          <h2 id="stack-title" className="card-title">
            The stack
          </h2>
        </Card>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STACK.map((s, i) => (
            <li key={s.name}>
              <Card
                shadow={(["teal", "pink", "purple", "black"] as const)[i % 4]}
                className="flex h-full flex-col gap-2"
              >
                <CardTitle level={3} className="self-start">
                  {s.name}
                </CardTitle>
                <p className="font-bold">{s.role}</p>
                <p>{s.detail}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="flow-title"
        className="grid grid-cols-1 gap-6 lg:grid-cols-[3fr_2fr]"
      >
        <Card shadow="pink">
          <CardTitle id="flow-title">What happens when you click</CardTitle>
          <ol className="flex list-inside list-decimal flex-col gap-2">
            {FLOW.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
        <Card shadow="black" className="flex flex-col gap-3">
          <CardTitle level={2} className="self-start">
            What it costs to run
          </CardTitle>
          <p>
            <span className="text-big font-extrabold">₹0</span> a month.
          </p>
          <p>
            Vercel&apos;s Hobby plan and Neon&apos;s free plan cover it, and neither plan needs a
            card: going over a limit pauses things instead of sending a bill.
          </p>
          <div className="mt-auto flex flex-wrap gap-3">
            <ButtonLink href="/builder" size="sm">
              Open the builder
            </ButtonLink>
            <ButtonLink href="/demo" size="sm" variant="ghost">
              See the demos
            </ButtonLink>
          </div>
        </Card>
      </section>
    </Container>
  );
}
