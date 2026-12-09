import Link from "next/link";
import { Suspense } from "react";
import { ActiveNavLinks } from "./ActiveNavLinks";
import { NavList } from "./nav";

/** Logo: 22px / 800, rotated -3deg, first letter pink. */
export function Logo() {
  return (
    <Link href="/" className="inline-block -rotate-3 text-logo no-underline">
      <span className="text-pink">S</span>ystems
    </Link>
  );
}

export function Header() {
  return (
    <header className="border-b-3 border-ink bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Logo />
        <nav aria-label="Main">
          {/* Reading the URL waits for the request, so show un-highlighted links first. */}
          <Suspense fallback={<NavList activeHref={null} />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
