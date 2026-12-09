"use client";

import { Badge, type BadgeColor } from "@/components/ui/Badge";
import type { Finding, Severity } from "@/lib/rules-engine";
import { cn } from "@/lib/cn";

/** Each severity has a word, an icon and a color. Never color alone (accessibility). */
export const SEVERITY_META: Record<
  Severity,
  { label: string; icon: string; badge: BadgeColor; fill: string }
> = {
  bad: { label: "Problem", icon: "✖", badge: "pink", fill: "bg-pink" },
  warn: { label: "Warning", icon: "⚠", badge: "yellow", fill: "bg-yellow" },
  info: { label: "Note", icon: "ℹ", badge: "white", fill: "bg-surface" },
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  const meta = SEVERITY_META[severity];
  return (
    <Badge color={meta.badge}>
      <span aria-hidden="true">{meta.icon}</span> {meta.label}
    </Badge>
  );
}

type FindingsListProps = {
  findings: Finding[];
  /** Optional: clicking a finding selects its first block. */
  onSelectNode?: (nodeId: string) => void;
  emptyText?: string;
};

export function FindingsList({
  findings,
  onSelectNode,
  emptyText = "Nothing to flag.",
}: FindingsListProps) {
  if (findings.length === 0) return <p className="text-muted">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {findings.map((f) => {
        const target = f.nodeIds[0];
        return (
          <li
            key={`${f.ruleId}-${f.nodeIds.join(",")}`}
            className={cn("border-2 border-ink p-3", SEVERITY_META[f.severity].fill)}
          >
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={f.severity} />
              <span className="font-bold">{f.title}</span>
            </div>
            <p className="mt-2">{f.message}</p>
            <p className="mt-1">
              <span className="font-bold">Fix: </span>
              {f.fix}
            </p>
            {onSelectNode && target && (
              <button
                type="button"
                onClick={() => onSelectNode(target)}
                className="mt-2 cursor-pointer font-bold underline underline-offset-4"
              >
                Show block{f.nodeIds.length > 1 ? "s" : ""}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
