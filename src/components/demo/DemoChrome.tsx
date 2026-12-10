import type { ReactNode } from "react";
import { Suspense } from "react";
import { ResetDemoButton } from "@/components/demo/ResetDemoButton";
import { StaticMap } from "@/components/demo/StaticMap";
import { TableDefinitions } from "@/components/demo/TableDefinitions";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import type { Preset } from "@/data/presets";
import type { ActionResult } from "@/lib/demo/guard";
import { MAX_ROWS } from "@/lib/demo/guard";

/** The top of every demo page: badges, title, intro, reset and "open in builder". */
export function DemoHeader({
  title,
  presetId,
  reset,
  children,
}: {
  title: string;
  presetId: string;
  reset: () => Promise<ActionResult>;
  children: ReactNode;
}) {
  return (
    // A solid card: text never sits directly on the dotted page background.
    <Card shadow="purple" as="header" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge color="teal" tilt="left">
          Live demo
        </Badge>
        <Badge color="white">Real Postgres on Neon</Badge>
      </div>
      <h1 className="text-big leading-tight font-extrabold">{title}</h1>
      <div className="flex max-w-3xl flex-col gap-2">{children}</div>
      <div className="flex flex-wrap items-center gap-3">
        <ResetDemoButton action={reset} />
        <ButtonLink href={`/builder?preset=${presetId}`} variant="secondary">
          Open this map in the builder
        </ButtonLink>
      </div>
      <p className="text-muted">
        A public sandbox: anyone can change it, and it resets itself every day.
      </p>
    </Card>
  );
}

/** Section headings sit on a small solid tag, never straight on the dot pattern. */
export const SECTION_HEADING = "self-start border-3 border-ink bg-surface px-3 pt-1 card-title";

/** A titled page section with an anchor, so links can jump to it. */
export function DemoSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-6 flex-col gap-4">
      <h2 id={`${id}-title`} className={SECTION_HEADING}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * "How this works": the system map, the demo's own explanation (children), the
 * guardrails every demo shares, and the real table definitions from Postgres.
 */
export function HowItWorks({
  preset,
  schema,
  children,
}: {
  preset: Preset;
  schema: string;
  children: ReactNode;
}) {
  return (
    <DemoSection id="how" title="How this works">
      <div className="flex flex-col gap-6">
        <Card shadow="purple">
          <CardTitle level={3}>The system behind it</CardTitle>
          <StaticMap preset={preset} />
          <p className="mt-3 text-muted">
            The same map as the {preset.name} preset in the builder. Next.js renders the dashboard
            on the server and reads Neon through Drizzle. Forms call Server Actions, which check
            every input with Zod before anything reaches the database.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {children}
          <Card shadow="pink">
            <CardTitle level={3}>Guardrails for a public demo</CardTitle>
            <ul className="flex list-inside list-['✓_'] flex-col gap-2">
              <li>Each table stops at {MAX_ROWS} rows, with a friendly message.</li>
              <li>Text fields have length limits, checked by Zod and by the database columns.</li>
              <li>
                Each visitor can make 20 changes a minute. The counter lives in Postgres, keyed by a
                one-way hash of the IP address, never the address itself.
              </li>
              <li>
                Every day a scheduled job wipes and refills the data in one transaction, so nobody
                ever sees a half-empty dashboard.
              </li>
              <li>The database password only exists on the server. The browser never sees it.</li>
            </ul>
          </Card>
        </div>

        <Card shadow="black">
          <CardTitle level={3}>The actual tables</CardTitle>
          <p className="mb-3 text-muted">
            Read live from Postgres&apos;s own catalog, so this is what the database really
            enforces, not what the code claims.
          </p>
          <Suspense fallback={<p className="text-muted">Reading table definitions…</p>}>
            <TableDefinitions schema={schema} />
          </Suspense>
        </Card>
      </div>
    </DemoSection>
  );
}

/** A small dark code block for SQL snippets. */
export function SqlBlock({ children }: { children: string }) {
  return (
    <pre className="relative mt-3 overflow-x-auto border-2 border-ink bg-ink p-3 font-mono text-[13px] text-paper">
      {children}
    </pre>
  );
}
