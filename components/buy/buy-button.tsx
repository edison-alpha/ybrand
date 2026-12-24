"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { Button } from "@/components/ui/button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { MIN_USD } from "@/lib/amount";

/** The amounts on offer when buying. */
export const AMOUNTS = ["1", "5", "20", "100"];
/** Finer steps for a finger that slides over the button, one every SLIDE_PX. */
const SLIDE = ["1", "2", "3", "5", "10", "15", "20", "25", "50", "75", "100"];
const SLIDE_PX = 22;
const STEP_MS = 700;

/**
 * Opens the buy sheet. While a finger or the mouse is on it the price rolls through the amounts, beginning with the
 * person's own `start`. A finger that slides sideways picks the amount itself. The sheet opens with the one showing.
 */
export function BuyButton(p: { name: string; start: string; onOpen: (usd: string) => void }) {
  const still = useReducedMotion();
  const [shown, setShown] = useState<string | null>(null);
  // The finger is already gone when the sheet opens, so what it saw is kept here.
  const seen = useRef(p.start);
  const finger = useRef<{ x: number; from: number | null } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);

  const show = (usd: string) => {
    seen.current = usd;
    setShown(usd);
  };
  const begin = () => {
    clearInterval(timer.current);
    const all = [p.start, ...AMOUNTS.filter((a) => +a > +p.start), ...AMOUNTS.filter((a) => +a < +p.start)];
    let at = 0;
    show(p.start);
    if (!still) timer.current = setInterval(() => show(all[++at % all.length]!), STEP_MS);
  };
  const end = () => {
    clearInterval(timer.current);
    finger.current = null;
    setShown(null);
  };
  const slide = (e: TouchEvent) => {
    const f = finger.current;
    if (!f) return;
    const moved = e.touches[0]!.clientX - f.x;
    if (f.from == null) {
      if (Math.abs(moved) < SLIDE_PX / 2) return;
      clearInterval(timer.current);
      f.from = Math.max(
        0,
        SLIDE.findLastIndex((a) => +a <= +seen.current),
      );
    }
    const at = Math.min(SLIDE.length - 1, Math.max(0, f.from + Math.round(moved / SLIDE_PX)));
    if (SLIDE[at] !== seen.current) navigator.vibrate?.(5);
    show(SLIDE[at]!);
  };

  return (
    <Button
      variant="primary"
      wide
      aria-label={`Buy ${p.name} from $${MIN_USD}`}
      className="touch-pan-y rounded-full select-none [-webkit-touch-callout:none]"
      onPointerEnter={(e) => e.pointerType === "mouse" && begin()}
      onPointerLeave={(e) => e.pointerType === "mouse" && end()}
      onTouchStart={(e) => {
        finger.current = { x: e.touches[0]!.clientX, from: null };
        begin();
      }}
      onTouchMove={slide}
      onTouchCancel={end}
      onTouchEnd={(e) => {
        // A long press or a slide gives no click, so a finger opens the sheet here. The click after a tap would land on it.
        e.preventDefault();
        const box = e.currentTarget.getBoundingClientRect();
        const y = e.changedTouches[0]!.clientY;
        if (finger.current && y > box.top - 24 && y < box.bottom + 24) p.onOpen(seen.current);
        end();
      }}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // A key press or a screen reader has seen no amount.
        p.onOpen(e.detail ? seen.current : p.start);
        end();
      }}
    >
      <span className="inline-flex items-center gap-[0.28em] leading-[1.2]">
        Buy {p.name} {shown ? "for" : "from"}
        <RollingNumber value={`$${shown ?? MIN_USD}`} />
      </span>
    </Button>
  );
}
