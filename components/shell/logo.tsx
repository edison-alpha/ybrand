"use client";

import { motion, type MotionStyle } from "motion/react";
import { useId } from "react";
import { cx } from "@/utils/cx";

export const BOWL = "M20 12C11 19 14 33 27 33C36 33 42 27 46 18";
export const STEM = "M50 13C51 25 49 36 43 45C38 52 31 55 23 53";
export const WEIGHT = 13.5;
export const GAP = 4;

/**
 * The ybrand mark: a "y" made of two pieces that lock together. The gap is the second piece, drawn wider, cut out of
 * the first. Hovering it writes it again, as on the splash (styles/icons.css). `draw` writes it on screen one piece after
 * the other. app/icon.svg and app/apple-icon.png are the same shape.
 */
export function Logo({ className, draw }: { className?: string; draw?: boolean }) {
  const cut = useId();
  const piece = (d: string, delay: number) => (
    <motion.path
      d={d}
      className={draw ? undefined : "mv"}
      style={{ "--m": "i-draw", "--t": ".45s", "--d": `${delay}s` } as MotionStyle}
      initial={draw ? { pathLength: 0, opacity: 0 } : false}
      animate={{ pathLength: 1, opacity: 1 }}
      transition={{
        pathLength: { duration: 0.45, ease: [0.3, 0.7, 0.2, 1], delay },
        opacity: { duration: 0.01, delay },
      }}
    />
  );
  return (
    <svg
      viewBox="0 0 64 64"
      className={cx("icon-host", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={WEIGHT}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
        <rect width="64" height="64" fill="#fff" stroke="none" />
        <path d={STEM} stroke="#000" strokeWidth={WEIGHT + 2 * GAP} />
      </mask>
      <g mask={`url(#${cut})`}>{piece(BOWL, 0.08)}</g>
      {piece(STEM, 0.3)}
    </svg>
  );
}
