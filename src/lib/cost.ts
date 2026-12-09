import type { CatalogOption, CostScale, MoneyRange } from "@/data/catalog";

export type MapCostTotals = Record<CostScale, MoneyRange> & {
  /** Payment fees can't be summed into a monthly figure, so they're listed separately. */
  perTransaction: { name: string; fees: string }[];
  /** True if any figure in the total is only partly verified or unverified. */
  includesUnverified: boolean;
};

const SCALES: CostScale[] = ["small", "medium", "large"];

/**
 * Sum the monthly ranges of every chosen option.
 * Options sharing a billing group (e.g. Supabase DB + Supabase Auth, one plan)
 * count once: we take the larger range of the group instead of adding them.
 */
export function totalCost(options: CatalogOption[]): MapCostTotals {
  const totals = {
    small: [0, 0],
    medium: [0, 0],
    large: [0, 0],
  } as Record<CostScale, [number, number]>;

  const groups = new Map<string, CatalogOption[]>();
  const standalone: CatalogOption[] = [];
  for (const o of options) {
    const g = o.cost.billingGroup;
    if (g) groups.set(g, [...(groups.get(g) ?? []), o]);
    else standalone.push(o);
  }

  for (const scale of SCALES) {
    for (const o of standalone) {
      totals[scale][0] += o.cost[scale][0];
      totals[scale][1] += o.cost[scale][1];
    }
    for (const members of groups.values()) {
      totals[scale][0] += Math.max(...members.map((o) => o.cost[scale][0]));
      totals[scale][1] += Math.max(...members.map((o) => o.cost[scale][1]));
    }
  }

  return {
    ...totals,
    perTransaction: options
      .filter((o) => o.cost.perTransaction)
      .map((o) => ({ name: o.name, fees: o.cost.perTransaction! })),
    includesUnverified: options.some((o) => o.cost.verified !== "yes"),
  };
}
