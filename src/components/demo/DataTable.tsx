import Form from "next/form";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { fieldClasses } from "@/components/ui/Input";
import { cn } from "@/lib/cn";
import type { TableQuery } from "@/lib/demo/params";

export type DataColumn<K extends string> = {
  /** The sort key, or a plain id for a column that can't be sorted. */
  key: K | `-${string}`;
  label: string;
  numeric?: boolean;
};

export type DataRow = { id: string; cells: ReactNode[] };

type Props<K extends string> = {
  /** The page's path, e.g. "/demo/shop". */
  path: string;
  /** The section id the table sits in, so links scroll back to it. */
  anchor: string;
  /** The page's current URL parameters (kept when sorting or paging). */
  params: Record<string, string>;
  query: TableQuery<K>;
  total: number;
  pages: number;
  pageSize: number;
  columns: DataColumn<K>[];
  rows: DataRow[];
  /** Plural noun for the count line: "orders". */
  noun: string;
  searchPlaceholder: string;
  caption: string;
};

/**
 * A search box, sortable column headers and page links. Everything lives in the URL
 * (?q=&sort=&dir=&page=), so the server does the work and any view can be shared.
 * Used by every demo; each one supplies its own columns and cells.
 */
export function DataTable<K extends string>({
  path,
  anchor,
  params,
  query,
  total,
  pages,
  pageSize,
  columns,
  rows,
  noun,
  searchPlaceholder,
  caption,
}: Props<K>) {
  const href = (changes: Record<string, string | null>) => hrefWith(path, params, changes, anchor);
  const sortHref = (key: string) =>
    href({
      sort: key,
      dir: query.sort === key && query.dir === "asc" ? "desc" : "asc",
      page: null,
    });

  const first = total === 0 ? 0 : (query.page - 1) * pageSize + 1;
  const last = Math.min(total, query.page * pageSize);
  const searchId = `${anchor}-search`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 border-3 border-ink bg-surface p-3">
        {/* next/form: a normal GET form that updates the URL without a full page reload. */}
        <Form action={path} scroll={false} className="flex flex-wrap items-end gap-2">
          {Object.entries(params)
            .filter(([k]) => !["q", "page"].includes(k))
            .map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
          <div className="flex min-w-60 flex-1 flex-col gap-1">
            <label htmlFor={searchId} className="font-bold">
              Search {noun}
            </label>
            <input
              id={searchId}
              name="q"
              type="search"
              defaultValue={query.q}
              maxLength={80}
              placeholder={searchPlaceholder}
              className={fieldClasses}
            />
          </div>
          <Button type="submit" variant="ghost">
            Search
          </Button>
          {query.q && (
            <ButtonLink
              href={href({ q: null, page: null })}
              variant="secondary"
              scroll={false}
              rel="nofollow"
            >
              Clear
            </ButtonLink>
          )}
        </Form>

        <p aria-live="polite" className="text-muted">
          {total === 0 ? `No ${noun} match` : `Showing ${first}–${last} of ${total} ${noun}`}
          {query.q && ` for “${query.q}”`}.
        </p>
      </div>

      {/* relative: hidden screen-reader labels (position: absolute) in far-right cells
          must stay inside this scroll box, or they'd stretch the whole page on phones. */}
      <div className="relative overflow-x-auto border-3 border-ink bg-surface">
        <table className="w-full min-w-170 text-left">
          <caption className="sr-only">{caption} Column headers sort the table.</caption>
          <thead className="border-b-3 border-ink bg-paper">
            <tr>
              {columns.map((c) => {
                const sortable = !c.key.startsWith("-");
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
                    {sortable ? (
                      <Link
                        href={sortHref(c.key)}
                        scroll={false}
                        rel="nofollow"
                        className="font-extrabold whitespace-nowrap hover:underline"
                      >
                        {c.label}
                        <span aria-hidden="true" className="ml-1 text-muted">
                          {active ? (query.dir === "asc" ? "▲" : "▼") : "↕"}
                        </span>
                      </Link>
                    ) : (
                      <span className="font-extrabold">
                        {c.label || <span className="sr-only">Actions</span>}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t-2 border-ink/15">
                {r.cells.map((cell, i) => (
                  <td
                    key={columns[i]?.key ?? i}
                    className={cn("px-3 py-2", columns[i]?.numeric && "text-right tabular-nums")}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav aria-label={`${noun} pages`} className="flex flex-wrap items-center gap-2">
          {query.page > 1 ? (
            <ButtonLink
              href={href({ page: String(query.page - 1) })}
              variant="secondary"
              size="sm"
              scroll={false}
              rel="nofollow"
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
              rel="nofollow"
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

/** A link that keeps the current URL but adds one parameter (e.g. ?order=<id>). */
export function hrefWith(
  path: string,
  params: Record<string, string>,
  changes: Record<string, string | null>,
  anchor?: string,
) {
  const p = new URLSearchParams(params);
  for (const [k, v] of Object.entries(changes)) {
    if (v === null) p.delete(k);
    else p.set(k, v);
  }
  const s = p.toString();
  return `${path}${s ? `?${s}` : ""}${anchor ? `#${anchor}` : ""}`;
}
