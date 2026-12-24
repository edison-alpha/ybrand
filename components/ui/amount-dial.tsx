"use client";

import { motion } from "motion/react";
import { useRef, type PointerEvent } from "react";
import { MIN_USD } from "@/lib/amount";
import { cx } from "@/utils/cx";

/** The end of the dial. More than this can be typed. */
export const DIAL_MAX = 100;
const TICKS = 41;
/** Free space beside the ticks, as in the class below. */
const SIDE = 12;

/**
 * Whole dollars along a row of ticks. A finger anywhere on it takes the amount there at once and slides on; a mouse
 * already shows the amount under it through `onPreview`, and a press keeps it. The range input under it is for keys
 * and screen readers.
 */
export function AmountDial({
  value,
  label,
  onChange,
  onPreview,
  className,
}: {
  value: number;
  label: string;
  onChange: (usd: number) => void;
  onPreview: (usd: number | null) => void;
  className?: string;
}) {
  // What it was before the press, for when the finger turns out to scroll the page.
  const before = useRef<number | null>(null);
  const shown = Math.min(DIAL_MAX, Math.max(MIN_USD, Math.round(value)));
  const at = ((shown - MIN_USD) / (DIAL_MAX - MIN_USD)) * (TICKS - 1);
  const under = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const part = (e.clientX - box.left - SIDE) / (box.width - 2 * SIDE);
    return Math.round(MIN_USD + Math.min(1, Math.max(0, part)) * (DIAL_MAX - MIN_USD));
  };
  return (
    <div
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        before.current = value;
        onPreview(null);
        onChange(under(e));
      }}
      onPointerMove={(e) => {
        if (before.current != null) onChange(under(e));
        else if (e.pointerType === "mouse") onPreview(under(e));
      }}
      onPointerUp={() => {
        before.current = null;
      }}
      onPointerCancel={() => {
        if (before.current != null) onChange(before.current);
        before.current = null;
      }}
      onPointerLeave={() => onPreview(null)}
      className={cx(
        "relative flex h-20 cursor-grab touch-pan-y items-center justify-between rounded-3xl px-3 select-none has-focus-visible:outline-2 has-focus-visible:outline-t1 active:cursor-grabbing",
        className,
      )}
    >
      {Array.from({ length: TICKS }, (_, i) => {
        const near = Math.max(0, 1 - Math.abs(i - at) / 5);
        return (
          <motion.span
            key={i}
            className="h-14 w-[3px] rounded-full bg-t1"
            initial={false}
            animate={{ scaleY: 0.22 + near * 0.78, opacity: 0.35 + near * 0.65 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
          />
        );
      })}
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`$${value}`}
        min={MIN_USD}
        max={DIAL_MAX}
        value={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />
    </div>
  );
}
