"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Whether a media query matches. False on the server and in the first client render. */
export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (fn: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", fn);
      return () => mq.removeEventListener("change", fn);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True on phone-width screens (same breakpoint as the `phone` Tailwind variant). */
export const usePhone = (): boolean => useMedia("(max-width: 760px)");
