import Form from "next/form";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { fieldClasses } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import {
  getBookingTable,
  PAGE_SIZE,
  type SortKey,
  type TableQuery,
} from "@/lib/demo/booking/queries";
import { formatMoney } from "@/lib/demo/money";
import { formatDay, formatTime } from "@/lib/demo/time";

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "when", label: "When" },
  { key: "customer", label: "Customer" },
  { key: "service", label: "Service" },
  { key: "staff", label: "Staff" },
  { key: "status", label: "Status" },
  { key: "price", label: "Price", numeric: true },
];

const STATUS_BADGE = { booked: "purple", completed: "teal", cancelled: "pink" } as const;

/** Search, sort and paging all live in the URL, so any view can be bookmarked or shared. */
export async function BookingsTable({
  query,
  params,
}: {
  query: TableQuery;
  params: Record<string, string>;
}) {
  const { rows, total, pages } = await getBookingTable(query);

  const href = (changes: Record<string, string | null>, hash = "all-bookings") => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    const s = p.toString();
    return `/demo/booking${s ? `?${s}` : ""}#${hash}`;
  };
  const sortHref = (key: SortKey) =>
    href({
      sort: key,
      dir: query.sort === key && query.dir === "asc" ? "desc" : "asc",
      page: null,
    });

  const first = total === 0 ? 0 : (query.page - 1) * PAGE_SIZE + 1;
  const last = Math.min(total, query.page * PAGE_SIZE);

  return (
    <div className="flex flex-col gap-4">
      {/* next/form: a normal GET form that updates the URL without a full page reload. */}
      <Form action="/demo/booking" scroll={false} className="flex flex-wrap items-end gap-2">
        {Object.entries(params)
          .filter(([k]) => !["q", "page"].includes(k))
          .map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
        <div className="flex min-w-60 flex-1 flex-col gap-1">
          <label htmlFor="booking-search" className="font-bold">
            Search bookings
          </label>
          <input
            id="booking-search"
            name="q"
            type="search"
            defaultValue={query.q}
            maxLength={80}
            placeholder="Customer, service, staff or status"
            className={fieldClasses}
          />
        </div>
        <Button type="submit" variant="ghost">
          Search
        </Button>
        {query.q && (
          <ButtonLink href={href({ q: null, page: null })} variant="secondary" scroll={false}>
            Clear
          </ButtonLink>
        )}
      </Form>

      <p aria-live="polite" className="text-muted">
        {total === 0 ? "No bookings match." : `Showing ${first}–${last} of ${total} bookings`}
        {query.q && ` for “${query.q}”`}.
      </p>

      <div className="overflow-x-auto border-3 border-ink bg-surface">
        <table className="w-full min-w-170 text-left">
          <caption className="sr-only">All bookings. Column headers sort the table.</caption>
          <thead className="border-b-3 border-ink bg-paper">
            <tr>
              {COLUMNS.map((c) => {
                const active = query.sort === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={
                      active ? (query.dir === "asc" ? "ascending" : "descending") : undefined
                    }
                    className={cn("px-3 py-2", c.numeric && "text-right")}
                  >
                    <Link
                      href={sortHref(c.key)}
                      scroll={false}
                      className="font-extrabold hover:underline"
                    >
                      {c.label}
                      <span aria-hidden="true" className="ml-1 text-muted">
                        {active ? (query.dir === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </Link>
                  </th>
                );
              })}
              <th scope="col" className="px-3 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id} className="border-t-2 border-ink/15">
                <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                  {formatDay(b.startsAt)}, {formatTime(b.startsAt)}
                </td>
                <td className="px-3 py-2">{b.customerName}</td>
                <td className="px-3 py-2">{b.serviceName}</td>
                <td className="px-3 py-2">{b.staffName}</td>
                <td className="px-3 py-2">
                  <Badge color={STATUS_BADGE[b.status]}>{b.status}</Badge>
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {formatMoney(b.price, b.currency)}
                </td>
                <td className="px-3 py-2 text-right">
                  <Link
                    href={href({ booking: b.id }, "calendar")}
                    scroll={false}
                    className="font-bold text-accent underline underline-offset-4"
                  >
                    Edit<span className="sr-only"> booking for {b.customerName}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label="Table pages" className="flex flex-wrap items-center gap-2">
          {query.page > 1 ? (
            <ButtonLink
              href={href({ page: String(query.page - 1) })}
              variant="secondary"
              size="sm"
              scroll={false}
            >
              <span aria-hidden="true">‹</span> Previous
            </ButtonLink>
          ) : (
            <Button variant="secondary" size="sm" disabled>
              <span aria-hidden="true">‹</span> Previous
            </Button>
          )}
          <p className="px-2 font-bold">
            Page {query.page} of {pages}
          </p>
          {query.page < pages ? (
            <ButtonLink
              href={href({ page: String(query.page + 1) })}
              variant="secondary"
              size="sm"
              scroll={false}
            >
              Next <span aria-hidden="true">›</span>
            </ButtonLink>
          ) : (
            <Button variant="secondary" size="sm" disabled>
              Next <span aria-hidden="true">›</span>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
