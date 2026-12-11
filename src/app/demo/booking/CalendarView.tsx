"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type MouseEvent, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";
import type { BookingOptions, BookingRow } from "@/lib/demo/booking/queries";
import {
  CLOSE_HOUR,
  OPEN_HOUR,
  SLOT_MINUTES,
  addDays,
  dayKey,
  formatDay,
  formatTime,
  minutesLabel,
  studioParts,
  atStudioTime,
  type DayKey,
} from "@/lib/demo/time";
import { BookingForm, type FormDefaults } from "./BookingForm";

const ROW = 24; // px per 30-minute slot
const SLOTS = ((CLOSE_HOUR - OPEN_HOUR) * 60) / SLOT_MINUTES;
const HEIGHT = SLOTS * ROW;

type Props = {
  view: "week" | "day";
  monday: DayKey;
  day: DayKey;
  today: DayKey;
  bookings: BookingRow[];
  options: BookingOptions;
  /** A booking to open straight away (from a ?booking= link in the table). */
  focus: BookingRow | null;
  /** The page's other URL parameters (table search etc.), kept when navigating. */
  query: Record<string, string>;
};

type Editing = { booking: BookingRow | null; defaults: FormDefaults; key: number };

const STATUS_STYLES: Record<BookingRow["status"], string> = {
  booked: "bg-accent text-on-accent",
  completed: "bg-teal text-ink",
  cancelled: "bg-stripes text-ink line-through opacity-80",
};

export function CalendarView({ view, monday, day, today, bookings, options, focus, query }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing | null>(
    focus ? { booking: focus, defaults: { day, time: OPEN_HOUR * 60 }, key: 0 } : null,
  );

  function href(changes: Record<string, string | null>) {
    const params = new URLSearchParams(query);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) params.delete(k);
      else params.set(k, v);
    }
    const s = params.toString();
    return `/demo/booking${s ? `?${s}` : ""}#calendar`;
  }

  function close() {
    setEditing(null);
    // Opened from a link? Drop ?booking= so a refresh doesn't open it again.
    if (query.booking) router.replace(href({ booking: null }), { scroll: false });
  }

  // Each opening gets the next number, so the form starts fresh instead of keeping old input.
  function open(booking: BookingRow | null, defaults: FormDefaults) {
    setEditing((prev) => ({ booking, defaults, key: (prev?.key ?? 0) + 1 }));
  }

  /** Clicked an empty spot: work out the time from how far down the column it was. */
  function openAt(e: MouseEvent<HTMLButtonElement>, columnDay: DayKey, staffId: string) {
    const rect = e.currentTarget.getBoundingClientRect();
    const slot = Math.min(SLOTS - 1, Math.max(0, Math.floor((e.clientY - rect.top) / ROW)));
    open(null, { day: columnDay, time: OPEN_HOUR * 60 + slot * SLOT_MINUTES, staffId });
  }

  const days = view === "week" ? Array.from({ length: 6 }, (_, i) => addDays(monday, i)) : [day];
  const step = view === "week" ? 7 : 1;
  const anchor = view === "week" ? monday : day;
  const prev = addDays(anchor, -step);
  const next = addDays(anchor, step);
  const rangeLabel =
    view === "week"
      ? `${formatDay(atStudioTime(monday, 720))} – ${formatDay(atStudioTime(addDays(monday, 5), 720))}`
      : formatDay(atStudioTime(day, 720));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <ButtonLink
          href={href({ week: prev, day: view === "day" ? prev : null })}
          variant="secondary"
          size="sm"
          scroll={false}
          rel="nofollow"
        >
          <span aria-hidden="true">‹</span> {view === "week" ? "Previous week" : "Previous day"}
        </ButtonLink>
        <ButtonLink
          href={href({ week: null, day: view === "day" ? today : null })}
          variant="secondary"
          size="sm"
          scroll={false}
          rel="nofollow"
        >
          Today
        </ButtonLink>
        <ButtonLink
          href={href({ week: next, day: view === "day" ? next : null })}
          variant="secondary"
          size="sm"
          scroll={false}
          rel="nofollow"
        >
          {view === "week" ? "Next week" : "Next day"} <span aria-hidden="true">›</span>
        </ButtonLink>
        <p className="mx-2 border-2 border-ink bg-surface px-2 py-0.5 font-bold" aria-live="polite">
          {rangeLabel}
        </p>
        <div className="ml-auto flex flex-wrap gap-2" role="group" aria-label="Calendar view">
          <ButtonLink
            href={href({ view: null, day: null, week: monday })}
            variant={view === "week" ? "primary" : "secondary"}
            size="sm"
            aria-current={view === "week" ? "page" : undefined}
            scroll={false}
            rel="nofollow"
          >
            Week
          </ButtonLink>
          <ButtonLink
            href={href({
              view: "day",
              day: view === "day" ? day : days.includes(today) ? today : monday,
            })}
            variant={view === "day" ? "primary" : "secondary"}
            size="sm"
            aria-current={view === "day" ? "page" : undefined}
            scroll={false}
            rel="nofollow"
          >
            Day
          </ButtonLink>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              open(null, { day: days.includes(today) ? today : days[0], time: OPEN_HOUR * 60 })
            }
          >
            + New booking
          </Button>
        </div>
      </div>

      <div className="relative overflow-x-auto border-3 border-ink bg-surface">
        <div className={cn("flex", view === "week" ? "min-w-190" : "min-w-160")}>
          {/* Time labels */}
          <div className="w-14 shrink-0 border-r-2 border-ink">
            <div className="h-16 border-b-2 border-ink" />
            <div className="relative" style={{ height: HEIGHT }}>
              {Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => (
                <span
                  key={i}
                  className="absolute right-2 text-xs text-muted tabular-nums"
                  style={{ top: i * 2 * ROW - 7 }}
                >
                  {i === 0 ? "" : minutesLabel((OPEN_HOUR + i) * 60)}
                </span>
              ))}
            </div>
          </div>

          {view === "week"
            ? days.map((d) => (
                <DayColumn
                  key={d}
                  title={
                    <Link
                      href={href({ view: "day", day: d })}
                      scroll={false}
                      rel="nofollow"
                      className="hover:underline"
                    >
                      {formatDay(atStudioTime(d, 720))}
                    </Link>
                  }
                  isToday={d === today}
                  lanes={options.staff.map((s) => ({
                    id: s.id,
                    label: initials(s.name),
                    fullLabel: s.name,
                    bookings: bookings.filter(
                      (b) => b.staffId === s.id && dayKey(b.startsAt) === d,
                    ),
                  }))}
                  compact
                  onEmpty={(e, staffId) => openAt(e, d, staffId)}
                  onBooking={(b) => open(b, { day: d, time: OPEN_HOUR * 60 })}
                  dayLabel={formatDay(atStudioTime(d, 720))}
                />
              ))
            : options.staff.map((s) => (
                <DayColumn
                  key={s.id}
                  title={
                    <>
                      {s.name}
                      <span className="block text-xs font-normal text-muted">{s.role}</span>
                    </>
                  }
                  isToday={false}
                  lanes={[
                    {
                      id: s.id,
                      label: "",
                      fullLabel: s.name,
                      bookings: bookings.filter(
                        (b) => b.staffId === s.id && dayKey(b.startsAt) === day,
                      ),
                    },
                  ]}
                  compact={false}
                  onEmpty={(e, staffId) => openAt(e, day, staffId)}
                  onBooking={(b) => open(b, { day, time: OPEN_HOUR * 60 })}
                  dayLabel={formatDay(atStudioTime(day, 720))}
                />
              ))}
        </div>
      </div>

      <ul
        className="flex flex-wrap gap-x-4 gap-y-1 self-start border-2 border-ink bg-surface px-2 py-1 text-muted"
        aria-label="Legend"
      >
        <li>
          <span className="mr-1 inline-block size-3 border-2 border-ink bg-teal align-middle" />{" "}
          Completed
        </li>
        <li>
          <span className="mr-1 inline-block size-3 border-2 border-ink bg-accent align-middle" />{" "}
          Booked
        </li>
        <li>
          <span className="mr-1 inline-block size-3 border-2 border-ink bg-stripes align-middle" />{" "}
          Cancelled (its slot is free again)
        </li>
        {view === "week" && (
          <li>
            Each day has one thin lane per staff member:{" "}
            {options.staff.map((s) => `${initials(s.name)} = ${s.name}`).join(", ")}.
          </li>
        )}
        <li>Times are studio time (IST).</li>
      </ul>

      <Dialog
        open={editing !== null}
        onClose={close}
        title={editing?.booking ? `Booking: ${editing.booking.customerName}` : "New booking"}
      >
        {editing && (
          <>
            {editing.booking && (
              <p className="text-muted">
                {editing.booking.serviceName} with {editing.booking.staffName},{" "}
                {formatDay(editing.booking.startsAt)} {formatTime(editing.booking.startsAt)}–
                {formatTime(editing.booking.endsAt)}
              </p>
            )}
            <BookingForm
              key={editing.key}
              options={options}
              booking={editing.booking}
              defaults={editing.defaults}
              onDone={close}
            />
          </>
        )}
      </Dialog>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

type Lane = { id: string; label: string; fullLabel: string; bookings: BookingRow[] };

function DayColumn({
  title,
  isToday,
  lanes,
  compact,
  onEmpty,
  onBooking,
  dayLabel,
}: {
  title: ReactNode;
  isToday: boolean;
  lanes: Lane[];
  compact: boolean;
  onEmpty: (e: MouseEvent<HTMLButtonElement>, staffId: string) => void;
  onBooking: (b: BookingRow) => void;
  dayLabel: string;
}) {
  return (
    <div
      className={cn(
        "min-w-0 flex-1 border-r-2 border-ink last:border-r-0",
        isToday && "bg-yellow/25",
      )}
    >
      <div className="flex h-16 flex-col justify-center border-b-2 border-ink px-2 text-sm font-bold">
        <div className="truncate">
          {title}
          {isToday && <span className="ml-1 text-xs font-normal">(today)</span>}
        </div>
        {compact && (
          <div className="mt-1 flex text-[11px] font-normal text-muted" aria-hidden="true">
            {lanes.map((l) => (
              <span key={l.id} className="flex-1 text-center">
                {l.label}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="relative flex" style={{ height: HEIGHT }}>
        {/* Hour lines */}
        {Array.from({ length: CLOSE_HOUR - OPEN_HOUR }, (_, i) => (
          <div
            key={i}
            className="pointer-events-none absolute inset-x-0 border-t border-ink/15"
            style={{ top: i * 2 * ROW }}
          />
        ))}
        {lanes.map((lane) => (
          <div key={lane.id} className="relative flex-1 border-r border-ink/10 last:border-r-0">
            <button
              type="button"
              className="absolute inset-0 cursor-copy hover:bg-yellow/30 focus-visible:bg-yellow/30"
              aria-label={`New booking with ${lane.fullLabel} on ${dayLabel}`}
              onClick={(e) => onEmpty(e, lane.id)}
            />
            {lane.bookings.map((b) => {
              const start = studioParts(b.startsAt).minutes;
              const end = studioParts(b.endsAt).minutes;
              const top = ((start - OPEN_HOUR * 60) / SLOT_MINUTES) * ROW;
              const height = ((end - start) / SLOT_MINUTES) * ROW - 2;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onBooking(b)}
                  className={cn(
                    "absolute inset-x-0.5 z-10 overflow-hidden border-2 border-ink px-1 text-left text-[11px] leading-tight",
                    "hover:z-20 hover:shadow-[3px_3px_0_var(--color-ink)] focus-visible:z-20",
                    STATUS_STYLES[b.status],
                  )}
                  style={{ top: top + 1, height }}
                  aria-label={`${formatTime(b.startsAt)} to ${formatTime(b.endsAt)}: ${b.serviceName} for ${b.customerName} with ${b.staffName}, ${b.status}. Edit.`}
                  title={`${formatTime(b.startsAt)}–${formatTime(b.endsAt)} ${b.customerName} · ${b.serviceName} (${b.status})`}
                >
                  {compact ? (
                    <span className="font-bold tabular-nums">{formatTime(b.startsAt)}</span>
                  ) : (
                    <>
                      <span className="font-bold tabular-nums">
                        {formatTime(b.startsAt)}–{formatTime(b.endsAt)}
                      </span>{" "}
                      <span className="font-bold">{b.customerName}</span>
                      <span className="block truncate">{b.serviceName}</span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
