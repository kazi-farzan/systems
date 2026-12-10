import { getSchemaInfo } from "@/lib/demo/schema-info";

/**
 * The demo's real tables, read live from Postgres's own catalog. If the code and the
 * database ever disagreed, this would show the database's version: the truth.
 */
export async function TableDefinitions({ schema }: { schema: string }) {
  const tables = await getSchemaInfo(schema);
  return (
    <div className="flex flex-col gap-3">
      {tables.map((t) => (
        <details key={t.name} className="border-2 border-ink bg-surface">
          <summary className="cursor-pointer px-3 py-2 font-bold">
            <span className="font-mono">
              {schema}.{t.name}
            </span>{" "}
            <span className="font-normal text-muted">
              ({t.columns.length} columns, {t.constraints.length} rules)
            </span>
          </summary>
          <div className="relative overflow-x-auto border-t-2 border-ink p-3">
            <table className="w-full text-left font-mono text-[13px]">
              <caption className="sr-only">Columns of {t.name}</caption>
              <thead>
                <tr>
                  <th scope="col" className="pr-4 pb-1 font-sans">
                    Column
                  </th>
                  <th scope="col" className="pr-4 pb-1 font-sans">
                    Type
                  </th>
                  <th scope="col" className="pr-4 pb-1 font-sans">
                    Required
                  </th>
                  <th scope="col" className="pb-1 font-sans">
                    Default
                  </th>
                </tr>
              </thead>
              <tbody>
                {t.columns.map((c) => (
                  <tr key={c.name} className="border-t border-ink/20">
                    <td className="py-1 pr-4 font-bold">{c.name}</td>
                    <td className="py-1 pr-4">{c.type}</td>
                    <td className="py-1 pr-4">{c.nullable ? "no" : "yes"}</td>
                    <td className="py-1 text-muted">{c.default ?? "none"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {t.constraints.length > 0 && (
              <>
                <h4 className="mt-3 font-bold">Rules the database enforces</h4>
                <ul className="mt-1 flex flex-col gap-1 font-mono text-[13px]">
                  {t.constraints.map((k) => (
                    <li key={k.name}>
                      <span className="font-bold">{k.name}</span>: {k.definition}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
