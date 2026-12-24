"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Change } from "@/components/ui/change";
import type { WelcomeBrand } from "@/components/welcome/slides";
import { pct, price } from "@/lib/format";

/** Two below the sign-in card and two above it. Those above need a window tall enough, so the best two are below. */
const HIGH = "[@media(max-height:719px)]:hidden";
const PLACES = [
  { at: "top-[calc(100%+22px)] -left-6", tilt: 3, seconds: 5.7 },
  { at: "top-[calc(100%+74px)] -right-3", tilt: -3, seconds: 6.6 },
  { at: `-top-35 -left-8 ${HIGH}`, tilt: -4, seconds: 5.2 },
  { at: `-top-46 -right-4 ${HIGH}`, tilt: 4, seconds: 6.1 },
];

/** The brands that rose most today, floating around the sign-in card on a computer. */
export function Movers({ brands }: { brands: WelcomeBrand[] }) {
  const still = useReducedMotion();
  const top = brands
    .filter((b) => b.change != null && b.price != null)
    .sort((a, b) => b.change! - a.change!)
    .slice(0, PLACES.length);
  if (!top.length) return null;
  const rising = top.every((b) => b.change! >= 0.05);
  return (
    <section aria-label={rising ? "Top gainers today" : "Top stocks today"} className="hidden lg:block">
      <motion.h2
        className={`absolute -top-53 left-1 text-[17px] font-bold text-shadow-[0_1px_8px_rgb(8_40_100/.5)] ${HIGH}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        {rising ? "Top gainers today" : "Top stocks today"}
      </motion.h2>
      <ul>
        {top.map((b, i) => {
          const p = PLACES[i]!;
          return (
            <motion.li
              key={b.id}
              className={`absolute ${p.at}`}
              initial={{ scale: 0, rotate: p.tilt * 5 }}
              animate={{ scale: 1, rotate: p.tilt }}
              transition={{ type: "spring", stiffness: 190, damping: 15, delay: 0.8 + i * 0.12 }}
            >
              <motion.div
                animate={still ? undefined : { y: [0, -11, 0], rotate: [0, p.tilt * -0.5, 0] }}
                transition={{ duration: p.seconds, repeat: Infinity, ease: "easeInOut", delay: i * 0.6 }}
              >
                <Link
                  href={`/brand/${b.id}`}
                  className="glass-video flex items-center gap-2.5 rounded-full py-1.5 pr-3 pl-1.5 whitespace-nowrap shadow-[0_10px_24px_rgb(8_30_70/.3)] transition hover:scale-106 active:scale-95"
                >
                  <CompanyLogo src={b.image} name={b.name} brand={b.id} size={46} />
                  <span className="leading-tight">
                    <span className="block text-[16px] font-bold tracking-tight">
                      {b.name.replace(/ \(.*/, "")}
                    </span>
                    <span className="block text-[13px] tabular-nums">{price(b.price!)}</span>
                  </span>
                  <span className="ml-1 text-[14px]">
                    <Change percent={b.change!}>{pct(b.change!, 1)}</Change>
                  </span>
                </Link>
              </motion.div>
            </motion.li>
          );
        })}
      </ul>
    </section>
  );
}
