import { cn } from "@/lib/cn";

type ProgressProps = {
  /** 0 to 100 */
  value: number;
  /** Visible label; also used as the accessible name. */
  label: string;
  className?: string;
};

/** Square bar, 3px border, pink/white 45deg striped fill. */
export function Progress({ value, label, className }: ProgressProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {/* Text sits on a solid fill, never on the stripes. */}
      <div className="flex justify-between font-medium">
        <span>{label}</span>
        <span>{Math.round(clamped)}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        className="h-5 border-3 border-ink bg-surface"
      >
        <div className="h-full bg-stripes" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
