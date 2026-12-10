/**
 * Reading a demo page's URL parameters safely. Anything a visitor can type into the
 * address bar is untrusted: unknown sort keys fall back to a default, numbers are clamped.
 */

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** URL parameters → plain strings (repeated params keep the first value). */
export function flatten(sp: Awaited<SearchParams>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value) out[k] = value.slice(0, 100);
  }
  return out;
}

export type TableQuery<K extends string> = {
  q: string;
  sort: K;
  dir: "asc" | "desc";
  page: number;
};

/** ?q=&sort=&dir=&page= → a validated table query. */
export function readTableQuery<K extends string>(
  params: Record<string, string>,
  sortKeys: readonly K[],
  defaultSort: K,
  defaultDir: "asc" | "desc" = "desc",
): TableQuery<K> {
  const sort = (sortKeys as readonly string[]).includes(params.sort)
    ? (params.sort as K)
    : defaultSort;
  const dir = params.dir === "asc" || params.dir === "desc" ? params.dir : defaultDir;
  return {
    q: (params.q ?? "").slice(0, 80),
    sort,
    dir,
    page: Math.max(1, Math.min(1000, Number.parseInt(params.page ?? "1", 10) || 1)),
  };
}

/** A UUID from the URL, or null (so a bad ?order=... never reaches the database). */
export function uuidParam(value: string | undefined): string | null {
  return value && /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}
