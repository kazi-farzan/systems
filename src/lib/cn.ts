/**
 * Join CSS class names, skipping false/null/undefined/empty values.
 *   cn("btn", isActive && "btn-active") -> "btn btn-active" or "btn"
 *
 * Note: this only *adds* classes. If two classes set the same property
 * (e.g. "p-4" and "p-2"), Tailwind decides by its own CSS order, not by the
 * order here. So components expose props (variant, size...) for real changes,
 * and `className` is for extra layout tweaks like margins or width.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
