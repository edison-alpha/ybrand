"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { type RefObject, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons/icon";
import { setSearch, useSearch } from "@/lib/search";

/**
 * The search on a computer: it rises from the foot of the screen and sinks again at the footer, which it would cover.
 * `end` marks the foot of the brands. Phones have it in the bottom bar (components/shell/tab-bar.tsx).
 */
export function DesktopSearch({ end }: { end: RefObject<HTMLElement | null> }) {
  const { text } = useSearch();
  const [atEnd, setAtEnd] = useState(false);
  const still = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // The footer starts about 100px under the brands.
    const seen = new IntersectionObserver(
      ([entry]) => setAtEnd(entry.isIntersecting || entry.boundingClientRect.top < 0),
      { rootMargin: "0px 0px -100px" },
    );
    seen.observe(end.current!);
    return () => seen.disconnect();
  }, [end]);

  const away = still ? { opacity: 0 } : { opacity: 0, y: 96, scale: 0.86 };
  return (
    <AnimatePresence>
      {!atEnd && (
        <motion.label
          className="glass-search fixed inset-x-0 bottom-6 z-30 mx-auto flex h-15 w-140 items-center gap-2.5 rounded-full pr-1 pl-4.5 max-lg:hidden"
          initial={away}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ ...away, transition: { duration: still ? 0 : 0.22, ease: [0.4, 0, 1, 1] } }}
          transition={still ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 28 }}
        >
          <Icon name="search" />
          <span className="sr-only">Search a product or company</span>
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            // Results come while typing, so the search key only has to put the keyboard away.
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            value={text}
            onChange={(e) => setSearch({ text: e.target.value })}
            placeholder="iPhone, Sprite, Nike"
            autoComplete="off"
            className="h-full flex-1 bg-transparent text-[17px] outline-none placeholder:text-t1 placeholder:opacity-75 [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                setSearch({ text: "" });
                input.current?.focus({ preventScroll: true });
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full transition active:scale-90"
            >
              <Icon name="close" />
            </button>
          )}
        </motion.label>
      )}
    </AnimatePresence>
  );
}
