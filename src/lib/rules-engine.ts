import type { CategoryId } from "@/data/categories";
import { OPTION_BY_ID, type Capability, type CatalogOption } from "@/data/catalog";
import type { NeedId } from "@/data/needs";

export type Severity = "info" | "warn" | "bad";

/** One block on the map, as the rules see it. */
export type Slot = {
  id: string;
  category: CategoryId;
  option: CatalogOption | undefined; // undefined = empty slot
};

/** Everything a rule may look at, with small helpers so rules read like sentences. */
export type MapFacts = {
  slots: Slot[];
  edges: { source: string; target: string }[];
  needs: Set<NeedId>;
  /** All blocks in a category. */
  inCategory: (category: CategoryId) => Slot[];
  /** Does this block's chosen option have a capability? */
  has: (slot: Slot, capability: Capability) => boolean;
  /** Is the chosen option one of these ids? */
  is: (slot: Slot, ...optionIds: string[]) => boolean;
};

/**
 * A rule returns the ids of the blocks it's about, or "map" for a whole-map finding,
 * or nothing (null / empty array) when everything is fine.
 */
export type RuleResult = string[] | "map" | null;

export type Rule = {
  id: string;
  severity: Severity;
  title: string;
  /** Plain-language explanation. */
  message: string;
  /** What to do about it. */
  fix: string;
  check: (facts: MapFacts) => RuleResult;
};

export type Finding = {
  ruleId: string;
  severity: Severity;
  title: string;
  message: string;
  fix: string;
  /** Affected blocks; empty = applies to the whole map. */
  nodeIds: string[];
};

type MapInput = {
  nodes: { id: string; data: { category: CategoryId; optionId: string | null } }[];
  edges: { source: string; target: string }[];
  needs: NeedId[];
};

export function buildFacts({ nodes, edges, needs }: MapInput): MapFacts {
  const slots: Slot[] = nodes.map((n) => ({
    id: n.id,
    category: n.data.category,
    option: n.data.optionId ? OPTION_BY_ID[n.data.optionId] : undefined,
  }));
  return {
    slots,
    edges,
    needs: new Set(needs),
    inCategory: (category) => slots.filter((s) => s.category === category),
    has: (slot, capability) => slot.option?.capabilities.includes(capability) ?? false,
    is: (slot, ...ids) => (slot.option ? ids.includes(slot.option.id) : false),
  };
}

const SEVERITY_ORDER: Record<Severity, number> = { bad: 0, warn: 1, info: 2 };

/** Run every rule against the map. Worst findings first. */
export function evaluate(rules: Rule[], facts: MapFacts): Finding[] {
  const findings: Finding[] = [];
  for (const rule of rules) {
    const result = rule.check(facts);
    if (!result || (Array.isArray(result) && result.length === 0)) continue;
    findings.push({
      ruleId: rule.id,
      severity: rule.severity,
      title: rule.title,
      message: rule.message,
      fix: rule.fix,
      nodeIds: result === "map" ? [] : [...new Set(result)],
    });
  }
  return findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
}

/** Findings grouped by block id, for node badges and the Warnings tab. */
export function findingsByNode(findings: Finding[]): Record<string, Finding[]> {
  const byNode: Record<string, Finding[]> = {};
  for (const f of findings) {
    for (const id of f.nodeIds) (byNode[id] ??= []).push(f);
  }
  return byNode;
}

export function worstSeverity(findings: Finding[]): Severity | null {
  if (findings.some((f) => f.severity === "bad")) return "bad";
  if (findings.some((f) => f.severity === "warn")) return "warn";
  return findings.length > 0 ? "info" : null;
}
