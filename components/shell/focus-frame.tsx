"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** How long the page must rest before the corners lock, and how long they stay locked, in ms. */
const REST = 140;
const LOCKED = 650;
/** Moving to another page scrolls too. That is not the reader's doing, so the corners stay away this long. */
const ARRIVAL = 400;

const CORNERS = ["tl", "tr", "bl", "br"];

/**
 * The four corners of a camera's viewfinder around the screen: they come up while the page scrolls, close in as it
 * comes to rest, like a camera that has found its focus, and go. The scanner has its own frame.
 */
export function FocusFrame() {
  const pathname = usePathname();
  const frame = useRef<HTMLDivElement>(null);
  const off = pathname === "/scan" || pathname === "/welcome";

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const arrived = performance.now();
    let timer = 0;
    const set = (state: string) => {
      if (el.dataset.state !== state) el.dataset.state = state;
    };
    const move = () => {
      if (performance.now() - arrived < ARRIVAL) return;
      // The hills are blue in both themes, so a corner over them is white.
      const sky = document.querySelector("main header")?.getBoundingClientRect().bottom ?? 0;
      el.toggleAttribute("data-sky-top", sky > 70);
      el.toggleAttribute("data-sky-bottom", sky > innerHeight - 30);
      set("moving");
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        set("locked");
        timer = window.setTimeout(() => set("away"), LOCKED);
      }, REST);
    };
    addEventListener("scroll", move, { passive: true });
    return () => {
      clearTimeout(timer);
      set("away");
      removeEventListener("scroll", move);
    };
  }, [pathname]);

  if (off) return null;
  return (
    <div ref={frame} aria-hidden data-state="away" className="focus-frame">
      {CORNERS.map((c) => (
        <span key={c} data-corner={c} />
      ))}
    </div>
  );
}
