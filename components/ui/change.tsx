import type { ReactNode } from "react";

/**
 * A rise in green, a fall in red, and plain for a percentage that shows as 0.0, on a small piece of glass. The sky and a
 * brand's own colour set --chip, --up and --down, so the text stays readable on a green or red brand.
 */
export function Change({ percent, children }: { percent: number; children: ReactNode }) {
  const flat = Math.abs(percent) < 0.05;
  const colour = flat ? "text-t1" : percent < 0 ? "text-(--down,var(--neg))" : "text-(--up,var(--pos))";
  return (
    <span
      className={`inline-block rounded-full bg-(--chip,var(--s2)) px-2.5 py-1 leading-tight font-bold tabular-nums text-shadow-none shadow-[inset_0_1px_0_rgb(255_255_255/.28)] [backdrop-filter:var(--chip-blur,none)] ${colour}`}
    >
      {children}
    </span>
  );
}
