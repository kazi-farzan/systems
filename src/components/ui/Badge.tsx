import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type BadgeColor = "yellow" | "pink" | "teal" | "purple" | "white";
export type BadgeTilt = "left" | "right" | "none";

const colorClasses: Record<BadgeColor, string> = {
  yellow: "bg-yellow text-ink",
  pink: "bg-pink text-ink",
  teal: "bg-teal text-ink",
  purple: "bg-accent text-on-accent",
  white: "bg-surface text-ink",
};

// The brief's slight rotations: -4deg, 3deg, 0deg. Badges are small, so tilting is allowed.
const tiltClasses: Record<BadgeTilt, string> = {
  left: "-rotate-4",
  right: "rotate-3",
  none: "",
};

type BadgeProps = ComponentProps<"span"> & {
  color?: BadgeColor;
  tilt?: BadgeTilt;
};

export function Badge({ color = "yellow", tilt = "none", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border-2 border-ink px-2 py-0.5",
        "text-xs leading-tight font-bold whitespace-nowrap",
        colorClasses[color],
        tiltClasses[tilt],
        className,
      )}
      {...props}
    />
  );
}
