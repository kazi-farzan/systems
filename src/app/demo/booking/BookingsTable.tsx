import Link from "next/link";
import { DataTable, hrefWith, type DataColumn } from "@/components/demo/DataTable";
import { Badge } from "@/components/ui/Badge";
import {
  getBookingTable,
  PAGE_SIZE,
  type SortKey,
  type TableQuery,
} from "@/lib/demo/booking/queries";
import { formatMoney } from "@/lib/demo/money";
import { formatDay, formatTime } from "@/lib/demo/time";

const COLUMNS: DataColumn<SortKey>[] = [
  { key: "when", label: "When" },
  { key: "customer", label: "Customer" },
  { key: "service", label: "Service" },
  { key: "staff", label: "Staff" },
  { key: "status", label: "Status" },
  { key: "price", label: "Price", numeric: true },
  { key: "-actions", label: "" },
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

  return (
    <DataTable
      path="/demo/booking"
      anchor="all-bookings"
      params={params}
      query={query}
      total={total}
      pages={pages}
      pageSize={PAGE_SIZE}
      columns={COLUMNS}
      noun="bookings"
      searchPlaceholder="Customer, service, staff or status"
      caption="All bookings."
      rows={rows.map((b) => ({
        id: b.id,
        cells: [
          <span key="when" className="whitespace-nowrap tabular-nums">
            {formatDay(b.startsAt)}, {formatTime(b.startsAt)}
          </span>,
          b.customerName,
          b.serviceName,
          b.staffName,
          <Badge key="status" color={STATUS_BADGE[b.status]}>
            {b.status}
          </Badge>,
          formatMoney(b.price, b.currency),
          <Link
            key="edit"
            href={hrefWith("/demo/booking", params, { booking: b.id }, "calendar")}
            scroll={false}
            rel="nofollow"
            className="font-bold text-accent underline underline-offset-4"
          >
            Edit<span className="sr-only"> booking for {b.customerName}</span>
          </Link>,
        ],
      }))}
    />
  );
}
