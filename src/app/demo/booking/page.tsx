import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { DemoHeader, HowItWorks, SECTION_HEADING, SqlBlock } from "@/components/demo/DemoChrome";
import { StatTile, StatTileSkeleton } from "@/components/demo/StatTile";
import { Card, CardTitle } from "@/components/ui/Card";
import { PRESET_BY_ID } from "@/data/presets";
import { resetBookingDemo } from "@/lib/demo/booking/actions";
import {
  SORT_KEYS,
  getBookingById,
  getBookingOptions,
  getBookingStats,
  getWeekBookings,
} from "@/lib/demo/booking/queries";
import { formatMoney } from "@/lib/demo/money";
import { flatten, readTableQuery, uuidParam, type SearchParams } from "@/lib/demo/params";
import { atStudioTime, dayKey, formatDay, parseDayKey, weekStart } from "@/lib/demo/time";
import { BookingCharts } from "./BookingCharts";
import { BookingsTable } from "./BookingsTable";
import { CalendarView } from "./CalendarView";

export const metadata: Metadata = {
  title: "Booking demo",
  // Every ?sort=/?page=/?order= variant is the same page: search engines index only this URL.
  alternates: { canonical: "/demo/booking" },
  description:
    "A live booking dashboard on a real Postgres database: week view, add, cancel and reschedule, with double bookings blocked by the database itself.",
};

export default function BookingDemoPage({ searchParams }: { searchParams: SearchParams }) {
  const preset = PRESET_BY_ID.booking;
  return (
    <Container className="flex flex-col gap-10">
      <DemoHeader title="Booking dashboard" presetId="booking" reset={resetBookingDemo}>
        <p>
          A wellness studio&apos;s schedule: five staff, six services, clients in India and abroad.
          Everything here reads and writes a real database. Add, reschedule or cancel a booking,
          then try booking someone who&apos;s already busy: the database itself says no.
        </p>
      </DemoHeader>

      <section aria-labelledby="overview-title" className="flex flex-col gap-6">
        <h2 id="overview-title" className={SECTION_HEADING}>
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
        <h2 id="calendar-title" className={SECTION_HEADING}>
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
        <h2 id="table-title" className={SECTION_HEADING}>
          All bookings
        </h2>
        <Suspense fallback={<p className="text-muted">Loading bookings…</p>}>
          <Table searchParams={searchParams} />
        </Suspense>
      </section>

      <HowItWorks preset={preset} schema="booking">
        <Card>
          <CardTitle level={3}>How double booking is prevented</CardTitle>
          <p>
            Checking &ldquo;is this slot free?&rdquo; in code and then saving has a gap: two people
            can check at the same moment, both see &ldquo;free&rdquo;, and both save. So the rule
            lives in the database, which handles one write at a time:
          </p>
          <SqlBlock>{`ALTER TABLE booking.bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    staff_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  )
  WHERE (status <> 'cancelled');`}</SqlBlock>
          <p className="mt-3">
            In words: no two bookings may have the <strong>same staff member</strong> and{" "}
            <strong>overlapping times</strong> (<code>&amp;&amp;</code> means
            &ldquo;overlaps&rdquo;). Cancelled bookings don&apos;t count, so their slot opens up
            again. A plain <code>UNIQUE (staff_id, starts_at)</code> would only catch bookings that
            start at the exact same minute, and miss 10:00–11:00 against 10:30–11:30.
          </p>
        </Card>
      </HowItWorks>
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
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {STAT_LABELS.map((l) => (
        <StatTileSkeleton key={l} label={l} />
      ))}
    </div>
  );
}

async function Stats() {
  const stats = await getBookingStats();
  const inr = stats.revenue.find((r) => r.currency === "INR")?.total ?? 0;
  const usd = stats.revenue.find((r) => r.currency === "USD")?.total ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
    uuidParam(params.booking) ? getBookingById(params.booking) : Promise.resolve(undefined),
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
  const query = readTableQuery(params, SORT_KEYS, "when");
  return <BookingsTable query={query} params={params} />;
}
