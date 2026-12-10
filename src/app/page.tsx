import type { Metadata } from "next";
import { DemoCard } from "@/components/demo/DemoCard";
import { StaticMap } from "@/components/demo/StaticMap";
import { Container } from "@/components/layout/Container";
import { MAIN_SITE_URL } from "@/components/layout/nav";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Circle, Squiggle, Triangle } from "@/components/ui/Decorations";
import { DEMOS } from "@/data/demos";
import { PRESET_BY_ID } from "@/data/presets";
import { SITE_TAGLINE } from "@/lib/site";

export const metadata: Metadata = {
  // The home page uses the full title, without the "· Systems" template.
  title: { absolute: "Systems · Farzan Kazi: backend and system design" },
  description:
    "I design and build the systems behind your app. Sketch a system and swap its parts to see tradeoffs, costs and starter files, then try four live dashboards on a real Postgres database.",
};

const FEATURES = [
  {
    title: "Swap any block",
    body: "Every block sits in a slot: frontend, backend, database, auth, payments, hosting. Drag a different option onto it, or pick one from its menu. Firebase, MariaDB, no wait, Postgres.",
  },
  {
    title: "See the tradeoffs",
    body: "Each swap shows what you gain and what you give up, in plain words, so a client can follow the reasoning, not just the answer.",
  },
  {
    title: "Catch problems early",
    body: "A rules engine flags mismatches as you go: WordPress on the wrong database, serverless functions running out of database connections, Indian customers with no UPI.",
  },
  {
    title: "Know the monthly cost",
    body: "A rough monthly estimate for every block, from free tier to growing, so budgets come up before the build, not after.",
  },
  {
    title: "Leave with starter files",
    body: "SQL tables, environment variables, a folder layout and a docker-compose file, generated from the map and ready to copy.",
  },
  {
    title: "Save it, share it",
    body: "Maps save in the browser and export to a JSON file, so a session's decisions don't disappear when the call ends.",
  },
];

export default function Home() {
  return (
    <Container className="flex flex-col gap-16">
      {/* ── Hero ── */}
      <section
        aria-labelledby="hero-title"
        className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-2"
      >
        {/* Decorations: landing page only, purely visual. */}
        <Triangle className="absolute -top-6 -left-2 -rotate-12 max-sm:hidden" />
        <Circle className="absolute right-4 -bottom-6 max-sm:hidden" />

        <Card shadow="purple" className="relative flex flex-col gap-5 sm:p-8">
          <div className="flex flex-wrap gap-2">
            <Badge color="yellow" tilt="left">
              Backend &amp; system design
            </Badge>
            <Badge color="teal" tilt="right">
              Free tiers first
            </Badge>
          </div>
          <h1 id="hero-title" className="text-big leading-tight font-extrabold">
            {SITE_TAGLINE}
          </h1>
          <p className="max-w-prose">
            Databases, APIs, logins, payments, email, hosting: the parts users never see but every
            app depends on. This site is how I plan them with you, and proof that I build them.
          </p>
          <Squiggle />
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/builder">Open the builder</ButtonLink>
            <ButtonLink href="/demo" variant="ghost">
              See the live demos
            </ButtonLink>
          </div>
        </Card>

        <Card shadow="teal" className="flex flex-col gap-3">
          <p className="font-bold">An online store, sketched in the builder:</p>
          <StaticMap preset={PRESET_BY_ID.ecommerce} />
          <p className="text-muted">
            Next.js, Postgres, Clerk for logins, Stripe for payments, R2 for images, Resend for
            email, all on Vercel. Every block can be swapped.
          </p>
        </Card>
      </section>

      {/* ── What the builder does ── */}
      <section aria-labelledby="builder-title" className="flex flex-col gap-6">
        <Card shadow="none" className="self-start">
          <h2 id="builder-title" className="card-title">
            The System Map Builder
          </h2>
          <p className="max-w-prose">
            A canvas I use while sitting with a client or a developer. We sketch the system together
            and change our minds out loud, and the map keeps up.
          </p>
        </Card>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <li key={f.title}>
              <Card
                shadow={(["teal", "pink", "purple"] as const)[i % 3]}
                className="flex h-full flex-col gap-2"
              >
                <CardTitle level={3} className="self-start">
                  {f.title}
                </CardTitle>
                <p>{f.body}</p>
              </Card>
            </li>
          ))}
        </ul>
        <div>
          <ButtonLink href="/builder">Try it: load a preset and swap a block</ButtonLink>
        </div>
      </section>

      {/* ── Live demos ── */}
      <section aria-labelledby="demos-title" className="flex flex-col gap-6">
        <Card shadow="none" className="self-start">
          <h2 id="demos-title" className="card-title">
            Four live demos, one real database
          </h2>
          <p className="max-w-prose">
            Drawing a system is the easy part. Each demo is a working dashboard on Postgres: add,
            edit and delete real rows, then open &ldquo;How this works&rdquo; to see the tables and
            the rules the database enforces.
          </p>
        </Card>
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {DEMOS.map((d) => (
            <li key={d.slug}>
              <DemoCard demo={d} />
            </li>
          ))}
        </ul>
      </section>

      {/* ── Back to the main site ── */}
      <section aria-labelledby="cta-title" className="relative">
        <Triangle className="absolute -top-5 right-6 rotate-12 max-sm:hidden" />
        {/* A plain panel, not <Card>: a Card's white fill can't be reliably overridden. */}
        <div className="flex flex-col items-start gap-4 border-3 border-ink bg-yellow p-5 shadow-memphis-black sm:p-8">
          <h2 id="cta-title" className="card-title">
            Building something that needs a backend?
          </h2>
          <p className="max-w-prose">
            I help founders and teams choose the right pieces, set them up properly and keep the
            monthly bill sensible. My portfolio, services and contact details are on my main site.
          </p>
          <ButtonLink href={MAIN_SITE_URL} target="_blank" rel="noopener noreferrer">
            Visit farzankazi.com <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </ButtonLink>
        </div>
      </section>
    </Container>
  );
}
