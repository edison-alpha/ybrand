"use client";

import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { useLogos } from "@/components/brand/use-logos";
import { Icon } from "@/components/icons/icon";
import { StreakBadge } from "@/components/shelf/streak";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TitledModal } from "@/components/ui/modal";
import { useSession } from "@/components/wallet/session-context";
import { api } from "@/lib/api";
import { useMedia } from "@/lib/hooks/use-phone";
import { inCatalog } from "@/lib/catalog";
import { money } from "@/lib/format";
import { SHELF, useLocalText, writeLocal } from "@/lib/hooks/use-local-flag";
import { parseShelf, shelfKey, viewShelf, type ShelfView } from "@/lib/shelf";

function useShelf(): ShelfView[] {
  const [text] = useLocalText(SHELF);
  const { address } = useSession();
  const { data } = useQuery({
    queryKey: ["holdings", address],
    queryFn: () => api.holdings(address!),
    enabled: !!address,
  });
  const logos = useLogos();
  return useMemo(
    () =>
      viewShelf(parseShelf(text), data?.stocks ?? []).map((i) => ({
        ...i,
        name: (i.brand && inCatalog(i.brand)?.name) || i.name,
        logo: (i.brand && logos[i.brand]) || i.logo,
      })),
    [text, data, logos],
  );
}

const isOwned = (i: ShelfView) => i.usd != null;
const status = (i: ShelfView) => (i.usd != null ? money(i.usd) : i.brand ? "From $1" : "Not for sale");

/** A brand as a coin: in colour once it is owned, grey until then. */
function Coin({ item, size }: { item: ShelfView; size: number }) {
  return (
    <span
      className={`block rounded-full transition duration-500 ${isOwned(item) ? "" : "opacity-60 grayscale"}`}
    >
      <CompanyLogo src={item.logo} name={item.name} brand={item.brand} size={size} />
    </span>
  );
}

export function Plank() {
  return <span aria-hidden className="plank block h-3 rounded-full" />;
}

/** A place still free: a dent the size of a coin. The next one to fill has a plus, the ones after it fade away. */
function EmptySlot({ after }: { after: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 52 52"
      className="size-13 shrink-0 text-t2"
      style={{ opacity: Math.max(0.3, 1 - after * 0.12) }}
    >
      <circle cx="26" cy="26" r="25" className="fill-s2" opacity="0.55" />
      <circle
        cx="26"
        cy="26"
        r="24"
        pathLength="60"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeDasharray="2 3"
        opacity="0.6"
      />
      {after === 0 && (
        <path
          className="mv"
          style={{ "--m": "i-turn", "--r": "90deg", "--o": "26px 26px" } as CSSProperties}
          d="M26 19v14M19 26h14"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/** The shelf on the home screen: the newest few, and the way to the rest. */
export function ShelfStrip() {
  const items = useShelf();
  const slots = useMedia("(min-width: 1024px)") ? 12 : 5;
  const owned = items.filter(isOwned).length;
  return (
    <div className="glass-flat relative mt-5 rounded-[28px] p-4.5 transition has-[a:active]:scale-[.98]">
      {/* Covers the whole card, except the free place below, which has a link of its own. */}
      <Link
        href={items.length ? "/shelf" : "/scan"}
        className="flex items-center justify-between gap-3 after:absolute after:inset-0 after:rounded-[28px]"
      >
        <span className="flex items-center gap-2.5 text-[22px] font-extrabold tracking-[-0.03em]">
          My shelf <StreakBadge />
        </span>
        <span className="flex items-center gap-1 text-[15px] text-t2">
          {items.length > 0 && `${owned} of ${items.length} owned`}
          <Icon name="chev-right" size={16} />
        </span>
      </Link>
      <div className="pointer-events-none mt-3 flex justify-between max-[349px]:[&>:last-child]:hidden">
        {Array.from({ length: slots }, (_, i) => {
          const item = items[i];
          return item ? (
            <motion.span
              key={shelfKey(item)}
              initial={{ y: -26, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 16, delay: i * 0.06 }}
            >
              <Coin item={item} size={52} />
            </motion.span>
          ) : i === items.length ? (
            <Link
              key={i}
              href="/scan"
              aria-label="Scan something for this place"
              className="pointer-events-auto relative rounded-full transition active:scale-90"
            >
              <EmptySlot after={0} />
            </Link>
          ) : (
            <EmptySlot key={i} after={i - items.length} />
          );
        })}
      </div>
      {!items.length && (
        <p className="mt-3 text-t2">Scan the things around you. Every brand you find lands here.</p>
      )}
    </div>
  );
}

/** How long a removal can be taken back. */
const UNDO_MS = 7000;

/** Every brand found or owned: three to a plank on a phone, more where there is room. */
export function Shelf() {
  const items = useShelf();
  const [open, setOpen] = useState<ShelfView | null>(null);
  /** Keys of the chosen brands, or null when not choosing. */
  const [chosen, setChosen] = useState<string[] | null>(null);
  /** The shelf as it was before the last removal. */
  const [undo, setUndo] = useState<{ text: string; count: number } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  // What is owned stays: it is in the wallet, not only on the shelf.
  const removable = items.filter((i) => !isOwned(i)).map(shelfKey);
  const notForSale = items.filter((i) => !isOwned(i) && !i.brand).map(shelfKey);
  const marked = (chosen ?? []).filter((k) => removable.includes(k));
  const allNotForSale = notForSale.length > 0 && notForSale.every((k) => marked.includes(k));
  const toggle = (key: string) =>
    setChosen(marked.includes(key) ? marked.filter((k) => k !== key) : [...marked, key]);
  const remove = (keys: string[]) => {
    writeLocal(SHELF, (text) => {
      setUndo({ text, count: keys.length });
      return JSON.stringify(parseShelf(text).filter((i) => !keys.includes(shelfKey(i))));
    });
    setChosen(null);
  };
  const undoBar = (
    <BottomBar show={!!undo && !chosen}>
      <span role="status" className="flex-1 pl-3 font-semibold">
        {undo?.count} removed
      </span>
      <Button
        className="rounded-full"
        onClick={() => {
          if (undo) writeLocal(SHELF, () => undo.text);
          setUndo(null);
        }}
      >
        Undo
      </Button>
    </BottomBar>
  );
  const tablet = useMedia("(min-width: 640px)");
  const desktop = useMedia("(min-width: 1024px)");
  const perRow = desktop ? 6 : tablet ? 4 : 3;
  const owned = items.filter(isOwned).length;
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, r) =>
    items.slice(r * perRow, (r + 1) * perRow),
  );

  if (!items.length)
    return (
      <>
        <Card className="mt-6 px-5 py-9 text-center">
          <h2 className="text-[20px] font-bold tracking-tight">Your shelf is empty</h2>
          <p className="mt-1 mb-5 text-t2">Start with what&apos;s near you: a drink, a shoe, your phone.</p>
          <ScanLink />
        </Card>
        {undoBar}
      </>
    );

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-6 px-1 lg:max-w-130 lg:px-0">
        <p className="text-[17px] text-t2">
          {owned === items.length
            ? "You own a piece of everything here."
            : `You own ${owned} of ${items.length}. Own a piece to bring a brand to life.`}
        </p>
        <span className="mt-3 block h-2.5 overflow-hidden rounded-full bg-s2">
          <motion.span
            className="block h-full origin-left rounded-full bg-ac"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: owned / items.length }}
            transition={{ type: "spring", stiffness: 90, damping: 18, delay: 0.2 }}
          />
        </span>
      </div>

      {removable.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button className="rounded-full" onClick={() => setChosen(chosen ? null : [])}>
            {chosen ? "Cancel" : "Select"}
          </Button>
          {chosen && notForSale.length > 0 && (
            <Button
              className="rounded-full"
              aria-pressed={allNotForSale}
              onClick={() =>
                setChosen(
                  allNotForSale
                    ? marked.filter((k) => !notForSale.includes(k))
                    : [...new Set([...marked, ...notForSale])],
                )
              }
            >
              {allNotForSale && <Icon name="tick" size={18} />} Not for sale ({notForSale.length})
            </Button>
          )}
        </div>
      )}

      <div className="mt-7 grid gap-7 lg:mt-10 lg:gap-12">
        {rows.map((row, r) => (
          <div key={row.map(shelfKey).join()}>
            <ul className="grid" style={{ gridTemplateColumns: `repeat(${perRow}, 1fr)` }}>
              {row.map((item, i) => (
                <li key={shelfKey(item)} className="relative">
                  <button
                    type="button"
                    onClick={() => (chosen ? toggle(shelfKey(item)) : setOpen(item))}
                    disabled={!!chosen && isOwned(item)}
                    aria-pressed={chosen ? marked.includes(shelfKey(item)) : undefined}
                    className="flex w-full flex-col items-center transition-opacity disabled:opacity-35"
                  >
                    <motion.span
                      className="relative"
                      initial={{ y: -46, opacity: 0, rotate: -12 }}
                      animate={{ y: 0, opacity: 1, rotate: 0 }}
                      whileHover={{ y: -8 }}
                      whileTap={{ y: -10, rotate: 8 }}
                      transition={{
                        type: "spring",
                        stiffness: 360,
                        damping: 15,
                        delay: Math.min(r * perRow + i, 12) * 0.05,
                      }}
                    >
                      <Coin item={item} size={88} />
                      {chosen && !isOwned(item) && <Check on={marked.includes(shelfKey(item))} />}
                    </motion.span>
                    {/* Leaves room for the plank, which is one piece across the row. */}
                    <span className="h-7" />
                    <span className="line-clamp-1 px-1 text-[15px] font-semibold">{item.name}</span>
                    <span className="line-clamp-1 px-1 text-[13px] text-t2 tabular-nums">{status(item)}</span>
                  </button>
                  {i === 0 && (
                    <span
                      className="pointer-events-none absolute top-21.5 left-0"
                      style={{ width: `${perRow * 100}%` }}
                    >
                      <Plank />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {open && (
        <Details item={open} onClose={() => setOpen(null)} onRemove={() => remove([shelfKey(open)])} />
      )}
      <BottomBar show={!!chosen}>
        <span role="status" className="flex-1 pl-3 font-semibold tabular-nums">
          {marked.length ? `${marked.length} selected` : "Tap what you want to remove"}
        </span>
        {marked.length > 0 && (
          <Button className="rounded-full text-neg!" onClick={() => remove(marked)}>
            Remove
          </Button>
        )}
      </BottomBar>
      {undoBar}
    </MotionConfig>
  );
}

/** The mark on a coin while choosing. */
function Check({ on }: { on: boolean }) {
  return (
    <span
      className={`absolute -top-1 -right-1 grid size-7.5 place-items-center rounded-full border-2 transition ${on ? "border-bg bg-ac text-acink" : "border-t3 bg-bg"}`}
    >
      {on && <Icon name="tick" size={18} />}
    </span>
  );
}

/** Floats over the shelf; on a phone just above the tab bar. */
function BottomBar({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="glass fixed inset-x-4 bottom-[calc(max(14px,env(safe-area-inset-bottom))+72px)] z-30 mx-auto flex h-15 max-w-100 items-center gap-3 rounded-full p-2 lg:bottom-6"
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 32 }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ScanLink() {
  return (
    <Link
      href="/scan"
      className="mx-auto flex h-13 max-w-80 items-center justify-center gap-2 rounded-full bg-ac text-[17px] font-semibold text-acink transition active:scale-[.97]"
    >
      <Icon name="scan" /> Scan something
    </Link>
  );
}

function Details({
  item,
  onClose,
  onRemove,
}: {
  item: ShelfView;
  onClose: () => void;
  onRemove: () => void;
}) {
  return (
    <TitledModal title={item.product ?? "On your shelf"} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <motion.span
          initial={{ scale: 0.6, rotate: -16 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 14, delay: 0.1 }}
        >
          <Coin item={item} size={136} />
        </motion.span>
        <h3 className="mt-4 text-[26px] leading-tight font-bold tracking-tight">{item.name}</h3>
        <p className="mt-1 font-semibold tabular-nums">
          {isOwned(item)
            ? `You own ${status(item)}`
            : item.brand
              ? status(item)
              : "Its stock isn't available here"}
        </p>
        {item.fact && <p className="mt-3 text-t2">{item.fact}</p>}
      </div>
      {item.brand && (
        <Link
          href={`/brand/${item.brand}`}
          className="mt-6 grid h-13 place-items-center rounded-full bg-ac text-base font-semibold text-acink transition active:scale-[.98]"
        >
          {isOwned(item) ? `See ${item.name}` : "Own a piece from $1"}
        </Link>
      )}
      {!isOwned(item) && (
        <Button
          wide
          className={`rounded-full text-neg! ${item.brand ? "mt-2" : "mt-6"}`}
          onClick={() => {
            onRemove();
            onClose();
          }}
        >
          Remove from shelf
        </Button>
      )}
    </TitledModal>
  );
}
