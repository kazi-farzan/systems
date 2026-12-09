import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "ghost" | "secondary" | "danger";
export type ButtonSize = "md" | "sm" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent", // main action: purple, white text
  ghost: "bg-yellow text-ink", // the brief's "ghost": yellow background
  secondary: "bg-surface text-ink", // quiet action
  danger: "bg-pink text-ink", // destructive (delete, reset)
};

const sizeClasses: Record<ButtonSize, string> = {
  md: "px-[18px] py-[10px]",
  sm: "px-3 py-1.5",
  icon: "size-9", // fixed 36px circle, no padding
};

/**
 * Shared look for anything button-shaped. Exported so other components
 * (e.g. a file-upload label) can look like a button too.
 */
export function buttonClasses({
  variant = "primary",
  size = "md",
  isLink = false,
}: { variant?: ButtonVariant; size?: ButtonSize; isLink?: boolean } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full border-3 border-ink",
    "text-body leading-tight font-extrabold whitespace-nowrap no-underline",
    "transition-transform duration-150",
    // Hover wiggle: rotate -3deg and grow 4%, only if the user allows motion.
    isLink
      ? "motion-safe:hover:-rotate-3 motion-safe:hover:scale-[1.04]"
      : "cursor-pointer motion-safe:enabled:hover:-rotate-3 motion-safe:enabled:hover:scale-[1.04] disabled:cursor-not-allowed disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
  );
}

type ButtonProps = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  variant,
  size,
  className,
  type = "button", // safer default: never accidentally submits a form
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={cn(buttonClasses({ variant, size }), className)} {...props} />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

/** Looks like a button, behaves like a link (use for navigation). */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses({ variant, size, isLink: true }), className)} {...props} />
  );
}

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children"> & {
  /** Required: screen readers announce this, since there is no visible text. */
  label: string;
  icon: ReactNode;
  variant?: ButtonVariant;
};

/** Round, icon-only button. `label` becomes the aria-label. */
export function IconButton({
  label,
  icon,
  variant = "secondary",
  className,
  type = "button",
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(buttonClasses({ variant, size: "icon" }), className)}
      {...props}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}
