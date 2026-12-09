"use client";

import { usePathname } from "next/navigation";
import { NAV_ITEMS, NavList } from "./nav";

/** Highlights the nav item for the current section (e.g. /demo/booking -> "Demos"). */
export function ActiveNavLinks() {
  const pathname = usePathname();
  const active = NAV_ITEMS.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  return <NavList activeHref={active?.href ?? null} />;
}
