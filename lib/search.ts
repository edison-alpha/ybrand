"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

/** The search on the home screen. The icon at the top, the bar at the bottom and the list between them share it. */
type Search = {
  text: string;
  /** On a phone: the tab bar has turned into the search field. */
  open: boolean;
};

const CLOSED: Search = { text: "", open: false };
export const PHONE_FIELD = "phone-search";

let now = CLOSED;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function setSearch(change: Partial<Search>): void {
  now = { ...now, ...change };
  listeners.forEach((fn) => fn());
}

export const closeSearch = (): void => setSearch(CLOSED);

/** An iPhone only shows its keyboard for a field that gets the focus during the tap itself, so the field is drawn at once. */
export function openSearch(): void {
  flushSync(() => setSearch({ open: true }));
  document.getElementById(PHONE_FIELD)?.focus({ preventScroll: true });
}

export const useSearch = (): Search =>
  useSyncExternalStore(
    subscribe,
    () => now,
    () => CLOSED,
  );
