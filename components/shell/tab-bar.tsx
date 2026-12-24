"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/icons/icon";
import { closeSearch, PHONE_FIELD, setSearch, useSearch } from "@/lib/search";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Brands", icon: "bag" },
  { href: "/scan", label: "Scan", icon: "scan" },
  { href: "/yours", label: "Wallet", icon: "wallet" },
];

/**
 * SAMA's floating glass tab bar, with the capsule that slides under the current tab. On the home screen it widens into
 * the search field. Hidden where a page has its own bar, and on a computer.
 */
export function TabBar() {
  const pathname = usePathname();
  const { open } = useSearch();
  const bar = useRef<HTMLDivElement>(null);
  const searching = open && pathname === "/";

  // The keyboard lies over the page without moving what is fixed to its foot, so the bar has to climb onto it.
  useEffect(() => {
    const view = window.visualViewport;
    if (!searching || !view) return;
    const lift = () => {
      const covered = window.innerHeight - view.height - view.offsetTop;
      bar.current?.style.setProperty("--keyboard", `${covered > 60 && view.scale === 1 ? covered : 0}px`);
    };
    lift();
    view.addEventListener("resize", lift);
    view.addEventListener("scroll", lift);
    return () => {
      view.removeEventListener("resize", lift);
      view.removeEventListener("scroll", lift);
    };
  }, [searching]);

  if (pathname === "/scan" || pathname === "/welcome" || pathname.startsWith("/brand/")) return null;
  // The shelf hangs under the brands on the home screen.
  const current = pathname === "/shelf" ? "/" : pathname;
  return (
    <div
      ref={bar}
      style={{ translate: searching ? "-50% calc(var(--keyboard, 0px) * -1)" : "-50%" }}
      className={`fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-30 h-15 overflow-hidden rounded-full transition-[width] duration-300 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none lg:hidden ${
        searching ? "glass-search w-[min(520px,calc(100vw-32px))]" : "glass-clear w-59"
      }`}
    >
      {searching ? <SearchForm /> : <Tabs current={current} />}
    </div>
  );
}

function Tabs({ current }: { current: string }) {
  return (
    <nav aria-label="Main" className="mx-auto flex w-59 p-1">
      {TABS.map((t) => {
        const active = current === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-label={t.label}
            aria-current={active ? "page" : undefined}
            className={`relative grid h-13 w-19 place-items-center rounded-full transition active:scale-95 ${active ? "text-t1" : "text-t2"}`}
          >
            {active && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-full bg-s2"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className={`relative grid ${active ? "icon-current" : ""}`}>
              <Icon name={t.icon} size={28} />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function SearchForm() {
  const { text } = useSearch();
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        // Results come while typing, so the search key only has to put the keyboard away.
        document.getElementById(PHONE_FIELD)?.blur();
      }}
      onKeyDown={(e) => e.key === "Escape" && closeSearch()}
      className="flex h-full items-center gap-2.5 pr-2 pl-5"
    >
      <Icon name="search" />
      <input
        id={PHONE_FIELD}
        type="search"
        enterKeyHint="search"
        aria-label="Search a product or company"
        value={text}
        onChange={(e) => setSearch({ text: e.target.value })}
        placeholder="iPhone, Sprite, Nike"
        autoComplete="off"
        className="h-full flex-1 bg-transparent text-[17px] outline-none placeholder:text-t1 placeholder:opacity-75 [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="button"
        aria-label="Close the search"
        onClick={closeSearch}
        className="grid size-11 shrink-0 place-items-center rounded-full bg-s2 transition active:scale-90"
      >
        <Icon name="close" />
      </button>
    </form>
  );
}
