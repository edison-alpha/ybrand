"use client";

import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useRef, useState } from "react";

const HOLD_S = 0.9;

/**
 * Real money needs more than a stray tap: the button fills while it is held and only then acts. Letting go early empties
 * it again. Enter and Space work the same way, and a screen reader's activation, which cannot be held, acts at once.
 */
export function HoldButton({
  label,
  disabled,
  onDone,
}: {
  label: string;
  disabled?: boolean;
  onDone: () => void;
}) {
  const fill = useMotionValue(0);
  const scale = useTransform(fill, [0, 1], [1, 0.95]);
  const run = useRef<AnimationPlaybackControls | null>(null);
  const [early, setEarly] = useState(false);
  useEffect(() => () => run.current?.stop(), []);

  const start = () => {
    if (disabled || run.current) return;
    setEarly(false);
    navigator.vibrate?.(8);
    run.current = animate(fill, 1, {
      duration: HOLD_S * (1 - fill.get()),
      ease: "linear",
      onComplete: () => {
        run.current = null;
        navigator.vibrate?.([20, 40, 30]);
        onDone();
      },
    });
  };
  const stop = () => {
    if (!run.current) return;
    run.current.stop();
    run.current = null;
    setEarly(true);
    animate(fill, 0, { type: "spring", stiffness: 260, damping: 26 });
  };
  const isKey = (key: string) => key === "Enter" || key === " ";

  return (
    <>
      <motion.button
        type="button"
        disabled={disabled}
        style={{ scale }}
        onPointerDown={(e) => e.button === 0 && start()}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!isKey(e.key)) return;
          e.preventDefault();
          if (!e.repeat) start();
        }}
        onKeyUp={(e) => {
          if (!isKey(e.key)) return;
          e.preventDefault();
          stop();
        }}
        // Keys are handled above, so a click without a pointer can only come from assistive software.
        onClick={(e) => e.detail === 0 && !disabled && onDone()}
        className="relative h-14 w-full touch-manipulation overflow-hidden rounded-full bg-ac text-[17px] font-semibold text-acink select-none [-webkit-touch-callout:none] disabled:bg-s2 disabled:text-t2"
      >
        <motion.span
          aria-hidden
          className="absolute inset-0 origin-left bg-[#0b8f55]"
          style={{ scaleX: fill }}
        />
        <span className="relative">{label}</span>
      </motion.button>
      <p aria-live="polite" className="mt-2 min-h-5 text-center text-[14px] text-t2">
        {early ? "Keep holding until it fills up" : ""}
      </p>
    </>
  );
}
