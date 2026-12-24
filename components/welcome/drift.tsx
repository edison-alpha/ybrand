"use client";

import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { art } from "@/lib/welcome-art";

/**
 * `x` and `y` are the middle, in hundredths of the screen; `w` is hundredths of its width. `near` runs from 0 (far off:
 * small, hazy, slow) to 1 (close by: large, out of focus, fast). `wide` only shows where there is sky to spare.
 */
type Thing = { name: string; x: number; y: number; w: number; turn: number; near: number; wide?: boolean };

const THINGS: Thing[] = [
  { name: "coin-ybrand", x: 0.5, y: 69, w: 9, turn: 14, near: 0.9 },
  { name: "pillow-heart", x: 10, y: 24, w: 4.4, turn: -14, near: 0.35, wide: true },
  { name: "dollar", x: 59, y: 18, w: 3.6, turn: 12, near: 0.15 },
  { name: "burst", x: 73, y: 12, w: 4.4, turn: 8, near: 0.4 },
  { name: "pillow-check", x: 99, y: 60, w: 8, turn: -12, near: 0.8, wide: true },
  { name: "pillow-up", x: 73, y: 87, w: 5, turn: 10, near: 0.5 },
];

/** Balloons in the sky around the slides on a computer, so the whole screen is one scene. They move with the slides. */
export function Drift({ progress }: { progress: MotionValue<number> }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 hidden overflow-hidden lg:block">
      {THINGS.map((t, i) => (
        <Floating key={t.name} {...t} delay={0.5 + i * 0.09} progress={progress} />
      ))}
    </div>
  );
}

function Floating(p: Thing & { delay: number; progress: MotionValue<number> }) {
  const still = useReducedMotion();
  const x = useTransform(p.progress, (at) => (still ? "0vw" : `${at * (-1 - p.near * 3)}vw`));
  return (
    <motion.div
      className={p.wide ? "absolute hidden xl:block" : "absolute"}
      style={{ left: `${p.x - p.w / 2}%`, top: `${p.y}%`, width: `${p.w}vw`, x }}
    >
      <motion.img
        src={art(p.name)}
        alt=""
        className="block w-full"
        style={{ filter: `blur(${p.near > 0.6 ? 3 : 1}px)` }}
        initial={{ scale: 0, rotate: p.turn - 40, y: "-50%" }}
        animate={{ scale: 1, rotate: p.turn, y: "-50%" }}
        transition={{ type: "spring", stiffness: 160, damping: 16, delay: p.delay }}
      />
    </motion.div>
  );
}
