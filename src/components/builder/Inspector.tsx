"use client";

import { useMemo } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { CATEGORY_BY_ID } from "@/data/categories";
import {
  CAPABILITY_LABELS,
  OPTION_BY_ID,
  diffCapabilities,
  optionsForCategory,
  type CatalogOption,
} from "@/data/catalog";
import { PRESET_BY_ID, type PresetId } from "@/data/presets";
import { generateStarterFiles } from "@/lib/generators";
import { worstSeverity, type Finding } from "@/lib/rules-engine";
import { BlockCost, MapCost } from "./CostSummary";
import { FindingsList, SEVERITY_META } from "./Findings";
import { StarterFilesTab } from "./StarterFiles";
import type { SlotNode, SwapEntry } from "./types";

type InspectorProps = {
  node: SlotNode;
  swaps: SwapEntry[];
  /** Findings about this block. */
  findings: Finding[];
  /** Findings about the whole map (no specific block). */
  mapFindings: Finding[];
  /** All chosen options on the map, for the cost totals. */
  mapOptions: CatalogOption[];
  /** The loaded preset: its records (entities) feed the generated schema. */
  presetId: PresetId | null;
  onSwap: (nodeId: string, optionId: string) => void;
  onDelete: (nodeId: string) => void;
  onClose: () => void;
};

/** The ordered list of options this slot has held: ["firestore", "mariadb", "postgresql"]. */
function trailFor(nodeId: string, swaps: SwapEntry[]): string[] {
  const mine = swaps.filter((s) => s.nodeId === nodeId);
  if (mine.length === 0) return [];
  const first = mine[0].from;
  return [...(first ? [first] : []), ...mine.map((s) => s.to)];
}

function TradeoffsTab({
  option,
  previous,
}: {
  option: CatalogOption;
  previous: CatalogOption | undefined;
}) {
  const diff = previous ? diffCapabilities(previous, option) : null;
  return (
    <div className="flex flex-col gap-4">
      <p>{option.summary}</p>

      {previous && diff && (diff.gained.length > 0 || diff.lost.length > 0) && (
        <section aria-labelledby="vs-previous" className="border-2 border-ink bg-paper p-3">
          <h4 id="vs-previous" className="font-bold">
            Compared with {previous.name}
          </h4>
          <ul className="mt-1">
            {diff.gained.map((c) => (
              <li key={c}>
                <span aria-hidden="true">+ </span>
                <span className="sr-only">Gains </span>
                {CAPABILITY_LABELS[c]}
              </li>
            ))}
            {diff.lost.map((c) => (
              <li key={c}>
                <span aria-hidden="true">− </span>
                <span className="sr-only">Loses </span>
                {CAPABILITY_LABELS[c]}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="pros">
        <h4 id="pros" className="font-bold">
          Pros
        </h4>
        <ul className="mt-1 list-inside list-['+_']">
          {option.pros.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cons">
        <h4 id="cons" className="font-bold">
          Cons
        </h4>
        <ul className="mt-1 list-inside list-['−_']">
          {option.cons.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="good-for">
        <h4 id="good-for" className="font-bold">
          Good for
        </h4>
        <p className="mt-1">{option.goodFor.join(" · ")}</p>
      </section>

      <section aria-labelledby="caps">
        <h4 id="caps" className="font-bold">
          Capabilities
        </h4>
        <ul className="mt-2 flex flex-wrap gap-2">
          {option.capabilities.map((c) => (
            <li key={c}>
              <Badge color="white">{CAPABILITY_LABELS[c]}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <a
        href={option.learnMoreUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="self-start font-bold text-accent underline underline-offset-4"
      >
        Learn more about {option.name} <span aria-hidden="true">↗</span>
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </div>
  );
}

function ChooseOptionTab({
  node,
  onSwap,
}: {
  node: SlotNode;
  onSwap: (nodeId: string, optionId: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p>Pick an option for this slot:</p>
      <ul className="flex flex-col gap-3">
        {optionsForCategory(node.data.category).map((o) => (
          <li key={o.id} className="border-2 border-ink p-3">
            <p className="font-bold">{o.name}</p>
            <p className="text-muted">{o.summary}</p>
            <Button
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => onSwap(node.id, o.id)}
            >
              Use {o.name}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Right panel: shown while a block is selected. */
export function Inspector({
  node,
  swaps,
  findings,
  mapFindings,
  mapOptions,
  presetId,
  onSwap,
  onDelete,
  onClose,
}: InspectorProps) {
  const worst = worstSeverity(findings);
  const category = CATEGORY_BY_ID[node.data.category];
  const option = node.data.optionId ? OPTION_BY_ID[node.data.optionId] : undefined;
  const trail = trailFor(node.id, swaps);
  const previousId = trail.length >= 2 ? trail[trail.length - 2] : undefined;
  const previous = previousId ? OPTION_BY_ID[previousId] : undefined;
  // Only re-generated when the map's choices or preset change, not on every render.
  const starter = useMemo(() => generateStarterFiles(mapOptions, presetId), [mapOptions, presetId]);

  return (
    <aside
      aria-labelledby="inspector-title"
      className="flex flex-col gap-4 overflow-y-auto border-ink bg-surface p-4 max-md:border-t-3 md:w-80 md:border-l-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <Badge color="yellow" tilt="left">
            {category.label}
          </Badge>
          <h2 id="inspector-title" className="mt-2 card-title">
            {option?.name ?? `Empty ${category.label} slot`}
          </h2>
        </div>
        <IconButton label="Close inspector" icon="✕" onClick={onClose} />
      </div>

      <Select
        label="Option"
        value={node.data.optionId ?? ""}
        onChange={(e) => onSwap(node.id, e.target.value)}
      >
        {node.data.optionId === null && (
          <option value="" disabled>
            Choose…
          </option>
        )}
        {optionsForCategory(node.data.category).map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </Select>

      {trail.length >= 2 && (
        <section aria-labelledby="trail-title">
          <h3 id="trail-title" className="font-bold">
            Swap history
          </h3>
          <p className="mt-1">{trail.map((id) => OPTION_BY_ID[id]?.name ?? id).join(" → ")}</p>
        </section>
      )}

      <Tabs
        label="Inspector"
        items={[
          {
            id: "tradeoffs",
            label: "Tradeoffs",
            content: option ? (
              <TradeoffsTab option={option} previous={previous} />
            ) : (
              <ChooseOptionTab node={node} onSwap={onSwap} />
            ),
          },
          {
            id: "warnings",
            label: "Warnings",
            badge: worst ? (
              <Badge color={SEVERITY_META[worst].badge} tilt="right">
                {findings.length}
                <span className="sr-only"> findings</span>
              </Badge>
            ) : undefined,
            content: (
              <div className="flex flex-col gap-4">
                <FindingsList findings={findings} emptyText="No warnings for this block." />
                {mapFindings.length > 0 && (
                  <section aria-labelledby="map-findings">
                    <h4 id="map-findings" className="mb-2 font-bold">
                      Whole map
                    </h4>
                    <FindingsList findings={mapFindings} />
                  </section>
                )}
              </div>
            ),
          },
          {
            id: "cost",
            label: "Cost",
            content: (
              <div className="flex flex-col gap-5">
                {option ? (
                  <BlockCost option={option} />
                ) : (
                  <p className="text-muted">Choose an option to see its cost.</p>
                )}
                <section aria-labelledby="map-cost">
                  <h4 id="map-cost" className="mb-2 font-bold">
                    Whole map total
                  </h4>
                  <MapCost options={mapOptions} />
                </section>
              </div>
            ),
          },
          {
            id: "files",
            label: "Starter files",
            content: (
              <StarterFilesTab
                starter={starter}
                focus={node.data.category}
                presetName={presetId ? PRESET_BY_ID[presetId].name : null}
              />
            ),
          },
        ]}
      />

      <Button variant="danger" size="sm" className="self-start" onClick={() => onDelete(node.id)}>
        Delete this block
      </Button>
    </aside>
  );
}
