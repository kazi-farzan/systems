import Link from "next/link";
import { cn } from "@/lib/cn";

export const NAV_ITEMS = [
  { href: "/builder", label: "Builder" },
  { href: "/demo", label: "Demos" },
  { href: "/about", label: "About" },
] as const;

export const MAIN_SITE_URL = "https://farzankazi.com";

const linkClasses =
  "border-2 px-3 py-1.5 font-medium transition-colors hover:border-ink hover:bg-yellow";

/**
 * The nav list itself. Plain component (no hooks), so the server can render it
 * as the Suspense fallback before the client knows the current URL.
 */
export function NavList({ activeHref }: { activeHref: string | null }) {
  return (
    <ul className="flex flex-wrap items-center gap-1 sm:gap-2">
      {NAV_ITEMS.map(({ href, label }) => {
        const isActive = activeHref === href;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(linkClasses, isActive ? "border-ink bg-yellow" : "border-transparent")}
            >
              {label}
            </Link>
          </li>
        );
      })}
      <li>
        <a
          href={MAIN_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(linkClasses, "border-transparent")}
        >
          farzankazi.com <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </li>
    </ul>
  );
}
