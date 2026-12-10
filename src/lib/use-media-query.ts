"use client";

import { useSyncExternalStore } from "react";

/**
 * True while a CSS media query matches, e.g. "(max-width: 767px)". Updates live when
 * the window is resized or a phone is rotated.
 *
 * On the server there is no window, so it answers `serverValue` (default false) and
 * corrects itself in the browser right after loading.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
