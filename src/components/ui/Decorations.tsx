import { cn } from "@/lib/cn";

/*
 * Memphis decorations. Use sparingly: landing page and empty states only.
 * All are purely decorative, so they're hidden from screen readers.
 */

export function Triangle({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 36" className={cn("size-10", className)}>
      <polygon points="20,3 37,33 3,33" className="fill-yellow stroke-ink" strokeWidth={3} />
    </svg>
  );
}

export function Circle({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-9 rounded-full border-3 border-ink bg-pink", className)}
    />
  );
}

export function Squiggle({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 80 20" className={cn("h-5 w-20", className)}>
      <polyline
        points="2,16 12,4 22,16 32,4 42,16 52,4 62,16 72,4 78,12"
        fill="none"
        className="stroke-accent"
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
