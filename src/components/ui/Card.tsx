import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

export type CardShadow = "teal" | "pink" | "purple" | "black" | "none";

const shadowClasses: Record<CardShadow, string> = {
  teal: "shadow-memphis",
  pink: "shadow-memphis-pink",
  purple: "shadow-memphis-purple",
  black: "shadow-memphis-black",
  none: "",
};

type CardProps = ComponentProps<"div"> & {
  /** Which hard shadow to use. Default teal. */
  shadow?: CardShadow;
  /** "md" = the standard 20px padding; "none" for edge-to-edge content like tables. */
  padding?: "md" | "none";
  /** Render as a <section>, <article> or <header> when the card is a meaningful region. */
  as?: "div" | "section" | "article" | "header";
};

/** Square corners, 3px ink border, solid white fill, hard offset shadow. Never rotated. */
export function Card({
  shadow = "teal",
  padding = "md",
  as: Tag = "div",
  className,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        "border-3 border-ink bg-surface",
        padding === "md" && "p-5",
        shadowClasses[shadow],
        className,
      )}
      {...props}
    />
  );
}

type CardTitleProps = ComponentProps<"h2"> & {
  /** Heading level, so the page keeps a correct outline (h1 > h2 > h3). */
  level?: 2 | 3 | 4;
};

/** 19px / 800 with the wavy pink underline. */
export function CardTitle({ level = 2, className, ...props }: CardTitleProps) {
  const Tag = `h${level}` as const;
  return <Tag className={cn("mb-3 card-title", className)} {...props} />;
}
