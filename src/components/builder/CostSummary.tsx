"use client";

import {
  COST_LAST_CHECKED,
  COST_SCALES,
  formatRange,
  type CatalogOption,
  type CostScale,
} from "@/data/catalog";
import { totalCost } from "@/lib/cost";

const SCALES: CostScale[] = ["small", "medium", "large"];
const SCALE_NAMES: Record<CostScale, string> = { small: "Small", medium: "Medium", large: "Large" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-10" -> "10 Dec 2026" (fixed format: same on server and browser). */
function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The honesty note the brief requires next to every cost figure. */
export function EstimateNote() {
  return (
    <p className="border-2 border-ink bg-yellow px-2 py-1 text-xs font-bold">
      Rough estimate, last checked {formatDate(COST_LAST_CHECKED)}. USD per month, before tax.
    </p>
  );
}

const VERIFIED_TEXT = {
  yes: "Figures read from the official pricing page.",
  partly: "Partly verified: some figures are rough.",
  no: "Not verified: check the pricing page before quoting.",
} as const;

/** Cost of one block at each scale. */
export function BlockCost({ option }: { option: CatalogOption }) {
  const { cost } = option;
  return (
    <div className="flex flex-col gap-3">
      <EstimateNote />
      <table className="w-full border-collapse">
        <caption className="sr-only">Monthly cost of {option.name} by scale</caption>
        <tbody>
          {SCALES.map((s) => (
            <tr key={s} className="border-b-2 border-ink last:border-b-0">
              <th scope="row" className="py-1.5 text-left font-medium">
                {SCALE_NAMES[s]}
              </th>
              <td className="py-1.5 text-right font-extrabold">{formatRange(cost[s])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {cost.perTransaction && (
        <p>
          <span className="font-bold">Plus per payment: </span>
          {cost.perTransaction}
        </p>
      )}
      <p>{cost.note}</p>
      <p className="text-muted">{VERIFIED_TEXT[cost.verified]}</p>
      <a
        href={cost.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start font-bold text-accent underline underline-offset-4"
      >
        Pricing source <span aria-hidden="true">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

/** Totals for the whole map at each scale. */
export function MapCost({ options }: { options: CatalogOption[] }) {
  const totals = totalCost(options);
  return (
    <div className="flex flex-col gap-3">
      <EstimateNote />
      <table className="w-full border-collapse">
        <caption className="sr-only">Estimated monthly cost of the whole map by scale</caption>
        <tbody>
          {SCALES.map((s) => (
            <tr key={s} className="border-b-2 border-ink last:border-b-0">
              <th scope="row" className="py-2 text-left font-medium">
                {SCALE_NAMES[s]}
                <span className="block text-xs text-muted">{COST_SCALES[s].split(": ")[1]}</span>
              </th>
              <td className="py-2 text-right text-card-title">{formatRange(totals[s])}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {totals.perTransaction.length > 0 && (
        <div>
          <p className="font-bold">Plus payment fees:</p>
          <ul className="mt-1 list-inside list-disc">
            {totals.perTransaction.map((p) => (
              <li key={p.name}>
                {p.name}: {p.fees}
              </li>
            ))}
          </ul>
        </div>
      )}
      {totals.includesUnverified && (
        <p className="text-muted">
          Some figures are only partly verified. Check each block&apos;s Cost tab.
        </p>
      )}
      <p className="text-muted">
        Counts {options.length} chosen block{options.length === 1 ? "" : "s"}. Empty slots
        aren&apos;t counted.
      </p>
    </div>
  );
}
