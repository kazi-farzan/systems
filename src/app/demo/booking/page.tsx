import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { ResetDemoButton } from "@/components/demo/ResetDemoButton";
import { StatTile, StatTileSkeleton } from "@/components/demo/StatTile";
import { StaticMap } from "@/components/demo/StaticMap";
import { TableDefinitions } from "@/components/demo/TableDefinitions";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { PRESET_BY_ID } from "@/data/presets";
import { resetBookingDemo } from "@/lib/demo/booking/actions";
import {
  SORT_KEYS,
  getBookingById,
  getBookingOptions,
  getBookingStats,
  getWeekBookings,
  type SortKey,
  type TableQuery,
} from "@/lib/demo/booking/queries";
import { MAX_ROWS } from "@/lib/demo/guard";
import { formatMoney } from "@/lib/demo/money";
import { atStudioTime, dayKey, formatDay, parseDayKey, weekStart } from "@/lib/demo/time";
import { BookingCharts } from "./BookingCharts";
import { BookingsTable } from "./BookingsTable";
import { CalendarView } from "./CalendarView";

export const metadata: Metadata = {
  title: "Booking demo",
  description:
    "A live booking dashboard on a real Postgres database: week view, add, cancel and reschedule, with double bookings blocked by the database itself.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** URL parameters → plain strings (repeated params keep the first value). */
function flatten(sp: Awaited<SearchParams>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) out[k] = value.slice(0, 100);
  }
  return out;
}

export default function BookingDemoPage({ searchParams }: { searchParams: SearchParams }) {
  const preset = PRESET_BY_ID.booking;
  return (
    <Container className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge color="teal" tilt="left">
            Live demo
          </Badge>
          <Badge color="white">Real Postgres on Neon</Badge>
        </div>
        <h1 className="text-big leading-tight font-extrabold">Booking dashboard</h1>
        <p className="max-w-3xl">
          A wellness studio&apos;s schedule: five staff, six services, clients in India and abroad.
          Everything here reads and writes a real database. Add, reschedule or cancel a booking,
          then try booking someone who&apos;s already busy: the database itself says no.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <ResetDemoButton action={resetBookingDemo} />
          <ButtonLink href="/builder?preset=booking" variant="secondary">
            Open this map in the builder
          </ButtonLink>
        </div>
        <p className="text-muted">
          A public sandbox: anyone can change it, and it resets itself every day.
        </p>
      </header>

      <section aria-labelledby="overview-title" className="flex flex-col gap-6">
        <h2 id="overview-title" className="self-start card-title">
          This week at a glance
        </h2>
        <Suspense fallback={<StatsFallback />}>
          <Stats />
        </Suspense>
      </section>

      <section
        id="calendar"
        aria-labelledby="calendar-title"
        className="flex scroll-mt-6 flex-col gap-4"
      >
        <h2 id="calendar-title" className="self-start card-title">
          Schedule
        </h2>
        <Suspense fallback={<p className="text-muted">Loading the schedule…</p>}>
          <Calendar searchParams={searchParams} />
        </Suspense>
      </section>

      <section
        id="all-bookings"
        aria-labelledby="table-title"
        className="flex scroll-mt-6 flex-col gap-4"
      >
        <h2 id="table-title" className="self-start card-title">
          All bookings
        </h2>
        <Suspense fallback={<p className="text-muted">Loading bookings…</p>}>
          <Table searchParams={searchParams} />
        </Suspense>
      </section>

      <section aria-labelledby="how-title" className="flex flex-col gap-6">
        <h2 id="how-title" className="self-start card-title">
          How this works
        </h2>
        <Card shadow="purple">
          <CardTitle level={3}>The system behind it</CardTitle>
          <StaticMap preset={preset} />
          <p className="mt-3 text-muted">
            The same map as the {preset.name} preset in the builder. Next.js renders the dashboard
            on the server and reads Neon through Drizzle. Forms call Server Actions, which check
            every input with Zod before anything reaches the database.
          </p>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardTitle level={3}>How double booking is prevented</CardTitle>
            <p>
              Checking &ldquo;is this slot free?&rdquo; in code and then saving has a gap: two
              people can check at the same moment, both see &ldquo;free&rdquo;, and both save. So
              the rule lives in the database, which handles one write at a time:
            </p>
            <pre className="mt-3 overflow-x-auto border-2 border-ink bg-ink p-3 font-mono text-[13px] text-paper">
              {`ALTER TABLE booking.bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    staff_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status <> 'cancelled');`}
            </pre>
            <p className="mt-3">
              In words: no two bookings may have the <strong>same staff member</strong> and{" "}
              <strong>overlapping times</strong> (<code>&amp;&amp;</code> means
              &ldquo;overlaps&rdquo;). Cancelled bookings don&apos;t count, so their slot opens up
              again. A plain <code>UNIQUE (staff_id, starts_at)</code> would only catch bookings
              that start at the exact same minute, and miss 10:00–11:00 against 10:30–11:30.
            </p>
          </Card>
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
                ever sees a half-empty calendar.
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
            <TableDefinitions schema="booking" />
          </Suspense>
        </Card>
      </section>
    </Container>
  );
}

// ── Live sections (each streams in on its own) ──────────────────────

const STAT_LABELS = [
  "Bookings this week",
  "Busiest this week",
  "Cancellation rate",
  "Booked revenue this week",
];

function StatsFallback() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {STAT_LABELS.map((l) => (
        <StatTileSkeleton key={l} label={l} />
      ))}
    </div>
  );
}

async function Stats() {
  await connection(); // "this week" depends on the current time, so render per request
  const stats = await getBookingStats(new Date());
  const inr = stats.revenue.find((r) => r.currency === "INR")?.total ?? 0;
  const usd = stats.revenue.find((r) => r.currency === "USD")?.total ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={STAT_LABELS[0]}
          value={stats.bookingsThisWeek}
          detail={`Week of ${formatDay(atStudioTime(stats.weekStart, 720))}, cancelled not counted`}
        />
        <StatTile
          label={STAT_LABELS[1]}
          value={<span className="text-[28px]">{stats.busiest?.name ?? "Nobody yet"}</span>}
          detail={stats.busiest ? `${stats.busiest.n} bookings` : "No bookings this week"}
          shadow="purple"
        />
        <StatTile
          label={STAT_LABELS[2]}
          value={`${Math.round(stats.cancellationRate * 100)}%`}
          detail={`Of ${stats.cancellationBase} bookings in the last 30 days`}
          shadow="pink"
        />
        <StatTile
          label={STAT_LABELS[3]}
          value={formatMoney(inr, "INR")}
          detail={
            usd
              ? `plus ${formatMoney(usd, "USD")} from online consults`
              : "No online consults this week"
          }
          shadow="black"
        />
      </div>
      <BookingCharts
        perDay={stats.perDay.map((d) => ({
          label: formatDay(atStudioTime(d.day, 720)).replace(",", ""),
          completed: d.completed,
          booked: d.booked,
          cancelled: d.cancelled,
        }))}
        perStaff={stats.perStaff}
      />
    </div>
  );
}

async function Calendar({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const params = flatten(await searchParams);
  const today = dayKey(new Date());
  const view = params.view === "day" ? "day" : "week";
  const day = parseDayKey(params.day) ?? today;
  const monday = weekStart(view === "day" ? day : (parseDayKey(params.week) ?? today));

  const [bookings, options, focus] = await Promise.all([
    getWeekBookings(monday),
    getBookingOptions(),
    params.booking && /^[0-9a-f-]{36}$/i.test(params.booking)
      ? getBookingById(params.booking)
      : Promise.resolve(undefined),
  ]);

  return (
    <CalendarView
      // A new key when the week changes resets the open dialog.
      key={`${view}-${monday}-${day}-${params.booking ?? ""}`}
      view={view}
      monday={monday}
      day={day}
      today={today}
      bookings={bookings}
      options={options}
      focus={focus ?? null}
      query={params}
    />
  );
}

async function Table({ searchParams }: { searchParams: SearchParams }) {
  const params = flatten(await searchParams);
  const sort = (SORT_KEYS as string[]).includes(params.sort) ? (params.sort as SortKey) : "when";
  const query: TableQuery = {
    q: (params.q ?? "").slice(0, 80),
    sort,
    dir: params.dir === "asc" ? "asc" : "desc",
    page: Math.max(1, Math.min(1000, Number.parseInt(params.page ?? "1", 10) || 1)),
  };
  return <BookingsTable query={query} params={params} />;
}
