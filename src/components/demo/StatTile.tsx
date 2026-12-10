import type { ReactNode } from "react";
import { Card, type CardShadow } from "@/components/ui/Card";

type StatTileProps = {
  label: string;
  value: ReactNode;
  /** One short line of context under the number. */
  detail?: ReactNode;
  shadow?: CardShadow;
};

/** A headline number: label on top, big 40px value, a line of context. */
export function StatTile({ label, value, detail, shadow = "teal" }: StatTileProps) {
  return (
    <Card shadow={shadow} className="flex flex-col gap-1">
      <p className="font-bold text-muted">{label}</p>
      <p className="text-big leading-none font-extrabold tabular-nums">{value}</p>
      {detail && <p className="text-muted">{detail}</p>}
    </Card>
  );
}

/** Placeholder with the same size, shown while the numbers load. */
export function StatTileSkeleton({ label }: { label: string }) {
  return (
    <Card shadow="none" className="flex flex-col gap-1" aria-busy="true">
      <p className="font-bold text-muted">{label}</p>
      <p className="text-big leading-none font-extrabold text-muted">…</p>
      <p className="text-muted">Loading</p>
    </Card>
  );
}
