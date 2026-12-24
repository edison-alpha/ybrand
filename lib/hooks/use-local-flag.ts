"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Company ids chosen on the welcome screens, separated by commas, and the dollar amount to start with. */
export const PICKS = "picks";
export const START = "start";
export const DEFAULT_START = 5;
/** "1" when the camera may only take a photo at the press of the button. */
export const BY_HAND = "scan-by-hand";
/** "light", "dark", or empty to follow the device. Applied by the script in app/layout.tsx. */
export const THEME = "theme";
/** A character's id from lib/avatars.ts, or an own photo as a data URL. Empty means the account's first character. */
export const AVATAR = "avatar";
/** The brands found or bought, as JSON. See lib/shelf.ts. */
export const SHELF = "shelf";
/** The days on which stock was bought. See lib/streak.ts. */
export const SAVES = "saves";
/** Receipts, as JSON. See lib/receipts.ts. */
export const RECEIPTS = "receipts";
/** The amount last chosen for a receipt: dollars, or "round". */
export const RECEIPT_AMOUNT = "receipt-amount";

/** Changes a stored text outside of rendering, from what is stored right now. A full storage leaves it as it was. */
export function writeLocal(key: string, change: (now: string) => string): void {
  const storageKey = `ybrand.${key}`;
  try {
    window.localStorage.setItem(storageKey, change(window.localStorage.getItem(storageKey) ?? ""));
  } catch {
    return;
  }
  listeners.forEach((fn) => fn());
}

/**
 * Text kept in localStorage and shared across components. Server render and first client render both see "", so there
 * is no hydration mismatch; the stored value applies right after.
 */
export function useLocalText(key: string): [string, (next: string) => void] {
  const storageKey = `ybrand.${key}`;
  const value = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(storageKey) ?? "",
    () => "",
  );
  const set = useCallback(
    (next: string) => {
      window.localStorage.setItem(storageKey, next);
      listeners.forEach((fn) => fn());
    },
    [storageKey],
  );
  return [value, set];
}

/** The same for a yes or no. */
export function useLocalFlag(key: string): [boolean, (next: boolean) => void] {
  const [text, setText] = useLocalText(key);
  return [text === "1", useCallback((next: boolean) => setText(next ? "1" : "0"), [setText])];
}
