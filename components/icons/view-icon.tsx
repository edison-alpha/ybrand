import type { CSSProperties } from "react";
import { cx } from "@/utils/cx";

export type ViewKind = "list" | "cards";

/** Its part of the hover movement, see styles/icons.css: the parts follow one another. */
const part = (move: string, turn: number, origin: string) => ({
  className: "mv",
  style: { "--m": move, "--t": ".4s", "--d": `${turn * 0.07}s`, "--o": origin } as CSSProperties,
});

/** The two layout glyphs for a list/cards switch: rounded bars for the list, a 2×2 grid of tiles for the cards. Colour follows the parent's text. */
export function ViewIcon({ kind, className }: { kind: ViewKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={cx("size-[18px]", className)}>
      {kind === "list" ? (
        <>
          <rect {...part("i-grow", 0, "3px 6px")} x="3" y="4.5" width="18" height="3.5" rx="1.75" />
          <rect {...part("i-grow", 1, "3px 12px")} x="3" y="10.25" width="18" height="3.5" rx="1.75" />
          <rect {...part("i-grow", 2, "3px 18px")} x="3" y="16" width="18" height="3.5" rx="1.75" />
        </>
      ) : (
        <>
          <rect {...part("i-pop", 0, "7.25px 7.25px")} x="3.5" y="3.5" width="7.5" height="7.5" rx="2.25" />
          <rect {...part("i-pop", 1, "16.75px 7.25px")} x="13" y="3.5" width="7.5" height="7.5" rx="2.25" />
          <rect {...part("i-pop", 3, "7.25px 16.75px")} x="3.5" y="13" width="7.5" height="7.5" rx="2.25" />
          <rect {...part("i-pop", 2, "16.75px 16.75px")} x="13" y="13" width="7.5" height="7.5" rx="2.25" />
        </>
      )}
    </svg>
  );
}
