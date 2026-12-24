"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { Found, Market } from "@ybrand/sdk";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Icon } from "@/components/icons/icon";
import { RollingNumber } from "@/components/ui/rolling-number";
import { pct, price } from "@/lib/format";

/** Where the checked picture lies on the page, as shares of it. */
export type Area = { left: number; top: number; width: number; height: number };
export type Shown = {
  key: number;
  found: Found[];
  area: Area;
  /** Opened again from the row of earlier finds, so there is no product in view to play the arrival on. */
  again?: boolean;
};

/** How long a logo stays on its product before it moves down into the card. */
const ON_PRODUCT_MS = 950;
/** Room between the product and its outline, as a share of the view. Also hides that the position is a few percent off. */
const ROOM = 0.045;
/** For an answer without a position: the middle of the view. */
const MIDDLE = { x: 0.2, y: 0.24, w: 0.6, h: 0.36 };

const logoId = (key: number, i: number) => `scan-${key}-${i}`;
/** What makes two finds the same company. */
export const findKey = (f: Found) => f.brand?.id ?? f.company;
const nameOf = (f: Found) => f.brand?.name ?? f.company;

/** True once the logos should be in the card. Both halves of the hand-over run the same clock. */
function useSettled(atOnce = false): boolean {
  const [settled, setSettled] = useState(atOnce);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), ON_PRODUCT_MS);
    return () => clearTimeout(t);
  }, []);
  return settled;
}

/** An outline that snaps onto each product found, with the owner's logo springing out of it. */
export function Locks({ shown }: { shown: Shown }) {
  const settled = useSettled();
  const { area } = shown;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {shown.found.map((f, i) => {
        const b = f.box ?? MIDDLE;
        const delay = i * 0.12;
        return (
          <motion.div
            key={i}
            className="absolute grid place-items-center"
            initial={{ left: "13%", top: "24%", width: "74%", height: "36%" }}
            animate={{
              left: `${(area.left + b.x * area.width - ROOM) * 100}%`,
              top: `${(area.top + b.y * area.height - ROOM / 2) * 100}%`,
              width: `${(b.w * area.width + ROOM * 2) * 100}%`,
              height: `${(b.h * area.height + ROOM) * 100}%`,
            }}
            transition={{ type: "spring", stiffness: 300, damping: 24, delay }}
          >
            <motion.span
              className="absolute inset-0 rounded-[26px] border-3 border-white shadow-[0_0_6px_rgb(0_0_0/.45)]"
              initial={{ opacity: 0 }}
              animate={{ opacity: settled ? 0 : 1 }}
              transition={{ duration: settled ? 0.35 : 0.12, delay: settled ? 0 : delay }}
            />
            {/* One ring that runs outward from the product, once. */}
            <motion.span
              className="absolute inset-0 rounded-[26px] border-2 border-white"
              initial={{ opacity: 0, scale: 1 }}
              animate={{ opacity: [0, 0.9, 0], scale: [1, 1.02, 1.28] }}
              transition={{ duration: 0.7, times: [0, 0.15, 1], ease: "easeOut", delay: delay + 0.28 }}
            />
            {!settled && (
              <motion.span
                layoutId={logoId(shown.key, i)}
                className="absolute rounded-full text-[28px]"
                initial={{ scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 340, damping: 15, delay: delay + 0.22 }}
              >
                <CompanyLogo src={f.brand ? f.brand.image : f.logo} name={nameOf(f)} size={76} />
              </motion.span>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}

function Arrive({ at, className, children }: { at: number; className?: string; children: ReactNode }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 22, delay: at }}
    >
      {children}
    </motion.div>
  );
}

function Price({ b }: { b: Market }) {
  if (b.price == null) return null;
  return (
    <span className="mt-0.5 flex items-center gap-2 text-[16px] font-semibold tabular-nums">
      <span className="sr-only">{price(b.price)}</span>
      <RollingNumber value={price(b.price)} />
      {b.change != null && (
        <span className={b.change < 0 ? "text-neg" : "text-pos"}>
          {pct(b.change, 1)}
          <span className="sr-only"> today</span>
        </span>
      )}
    </span>
  );
}

/** What was found. Neutral glass: the logo is the only colour, and it lands here from the product. */
export function Answer({ shown, onClose }: { shown: Shown; onClose: () => void }) {
  const settled = useSettled(shown.again);
  if (!settled) return null;
  const only = shown.found.length === 1 ? shown.found[0]! : null;
  return (
    <motion.section
      role="status"
      // Only fades: moving the card would throw off the logos flying into it.
      className="glass-video relative w-full max-w-110 rounded-[34px] p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      <button
        type="button"
        aria-label="Close this answer"
        onClick={onClose}
        className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full bg-white/15 transition active:scale-95"
      >
        <Icon name="close" />
      </button>
      {only ? (
        <One f={only} id={logoId(shown.key, 0)} />
      ) : (
        <ul className="pr-12">
          {shown.found.map((f, i) => (
            <li key={i}>
              <Several f={f} id={logoId(shown.key, i)} at={i * 0.07} />
            </li>
          ))}
        </ul>
      )}
    </motion.section>
  );
}

/** Everything found since the camera opened, newest first. Tapping one opens its answer again. */
export function Earlier({
  finds,
  shown,
  onOpen,
}: {
  finds: Found[];
  shown: Shown | null;
  onOpen: (f: Found) => void;
}) {
  return (
    <ul
      aria-label="Found since you opened the camera"
      className="mt-3 flex max-w-full gap-2.5 overflow-x-auto p-1 [scrollbar-width:none]"
    >
      {finds.map((f) => {
        const open = !!shown?.found.some((s) => findKey(s) === findKey(f));
        return (
          <motion.li
            key={findKey(f)}
            layout
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <button
              type="button"
              aria-label={`Show ${nameOf(f)} again`}
              aria-pressed={open}
              onClick={() => onOpen(f)}
              className="block rounded-full text-[18px] outline-white transition active:scale-90 aria-pressed:outline-3"
            >
              <CompanyLogo src={f.brand ? f.brand.image : f.logo} name={nameOf(f)} size={48} />
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}

function Head({ f, id, big, at }: { f: Found; id: string; big: boolean; at: number }) {
  return (
    <>
      <motion.span
        layoutId={id}
        className={`shrink-0 rounded-full ${big ? "text-[28px]" : "text-[22px]"}`}
        transition={{ type: "spring", stiffness: 240, damping: 24, delay: at }}
      >
        <CompanyLogo src={f.brand ? f.brand.image : f.logo} name={nameOf(f)} size={big ? 76 : 56} />
      </motion.span>
      <motion.span
        className="flex-1"
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.14 + at }}
      >
        {f.product && (
          <span className="line-clamp-1 text-[14px]">{big ? `${f.product} from` : f.product}</span>
        )}
        <span
          className={`line-clamp-2 leading-tight font-bold tracking-tight ${big ? (nameOf(f).length > 12 ? "text-[21px]" : "text-[26px]") : "text-[19px]"}`}
        >
          {nameOf(f)}
        </span>
        {f.brand ? (
          <Price b={f.brand} />
        ) : (
          <span className="mt-0.5 block text-[15px]">
            {f.isPrivate ? "Not on the stock market" : "Not available here yet"}
          </span>
        )}
      </motion.span>
    </>
  );
}

function Several({ f, id, at }: { f: Found; id: string; at: number }) {
  const row = "flex items-center gap-3.5 rounded-[22px] p-2";
  const head = <Head f={f} id={id} big={false} at={at} />;
  return f.brand ? (
    <Link href={`/brand/${f.brand.id}`} className={`${row} transition active:scale-[.97] active:bg-white/10`}>
      {head}
      <Icon name="chev-right" />
    </Link>
  ) : (
    <div className={row}>{head}</div>
  );
}

function One({ f, id }: { f: Found; id: string }) {
  return (
    <>
      <div className="flex items-center gap-4 p-1 pr-13">
        <Head f={f} id={id} big at={0} />
      </div>
      {f.fact && (
        <Arrive at={0.2} className="mt-3 px-1 text-[16px]">
          <p>{f.fact}</p>
        </Arrive>
      )}
      {f.brand ? (
        <Arrive at={0.28} className="mt-4">
          <Link
            href={`/brand/${f.brand.id}`}
            className="grid h-13 place-items-center rounded-full bg-white text-[17px] font-semibold text-black transition active:scale-[.97]"
          >
            Own a piece from $1
          </Link>
        </Arrive>
      ) : (
        f.similar.length > 0 && (
          <Arrive at={0.28} className="mt-4">
            <h2 className="px-1 text-[15px] font-semibold">Companies that make similar things</h2>
            <ul className={`mt-2 grid gap-2 ${f.similar.length > 1 ? "grid-cols-2" : ""}`}>
              {f.similar.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/brand/${b.id}`}
                    className="flex items-center gap-2.5 rounded-[22px] bg-white/12 p-2.5 transition active:scale-[.96]"
                  >
                    <CompanyLogo src={b.image} name={b.name} size={40} />
                    <span className="flex-1">
                      <span className="line-clamp-2 leading-tight font-semibold">{b.name}</span>
                      {b.price != null && (
                        <span className="block text-[14px] tabular-nums">{price(b.price)}</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Arrive>
        )
      )}
    </>
  );
}
