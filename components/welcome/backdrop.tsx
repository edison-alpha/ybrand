"use client";

import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { art } from "@/lib/welcome-art";

/**
 * The hills behind the welcome screens. The picture is wider than the screen and slides along with `progress` (0 to 1).
 * On a phone it ends in dark grass, where the buttons are.
 */
export function Backdrop({ progress }: { progress?: MotionValue<number> }) {
  const middle = useMotionValue(0.5);
  const at = progress ?? middle;
  const left = useTransform(at, (p) => `${p * 100}%`);
  const x = useTransform(at, (p) => `${p * -100}%`);
  return (
    <div aria-hidden className="fixed inset-0 overflow-hidden bg-[#143a0d]">
      <motion.img
        src={art("sky")}
        alt=""
        style={{ left, x }}
        className="absolute top-0 h-[84%] w-auto max-w-none min-w-[125vw] mask-[linear-gradient(#000_78%,transparent)] object-cover object-[50%_80%] lg:h-full lg:mask-none"
      />
    </div>
  );
}
