"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Height of one digit's window, in em. Tall enough that no font clips. */
const LINE = 1.2;

/**
 * A number whose digits roll like an odometer: up when the digit grows, down when it shrinks. Each digit is keyed by
 * its place (ones, tens, tenths), so going from 5 to 20 turns the ones and slides a new tens digit in. Decorative for
 * screen readers: the caller says the value in text.
 *
 * Each window cuts off what leaves it, a text shadow too, which would show as boxes. So the digits carry none, and the
 * whole number gets --number-shadow instead. The windows are a little wider than the digit, for tight letter spacing.
 */
export function RollingNumber({ value }: { value: string }) {
  const still = useReducedMotion();
  const roll = still ? { duration: 0 } : { type: "spring" as const, stiffness: 190, damping: 25 };
  const size = still ? { duration: 0 } : { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] as const };
  const point = value.includes(".") ? value.indexOf(".") : value.length;

  return (
    <span
      aria-hidden
      className="inline-flex tabular-nums text-shadow-none [filter:var(--number-shadow,none)]"
      style={{ height: `${LINE}em`, lineHeight: LINE }}
    >
      <AnimatePresence initial={false}>
        {[...value].map((char, i) => (
          <motion.span
            key={`${/\d/.test(char) ? "d" : char}${point - i}`}
            className="-mx-[0.1em] inline-block overflow-hidden px-[0.1em]"
            style={{ height: `${LINE}em` }}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={size}
          >
            {/\d/.test(char) ? (
              <motion.span
                className="block"
                initial={{ y: "0em" }}
                animate={{ y: `${-Number(char) * LINE}em` }}
                transition={roll}
              >
                {DIGITS.map((d) => (
                  <span key={d} className="block" style={{ height: `${LINE}em` }}>
                    {d}
                  </span>
                ))}
              </motion.span>
            ) : (
              char
            )}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}
