import type { CSSProperties } from "react";

/** Movements from styles/icons.css: the plus and the circle of arrows turn onto themselves, the arrow flies off. */
const MOVES = {
  add: { "--m": "i-turn", "--r": "90deg" },
  send: { "--m": "i-pass", "--x": "0px", "--y": "-12px" },
  swap: { "--m": "i-turn", "--r": "180deg" },
};

const PATHS = {
  add: "M12 5v14M5 12h14",
  send: "M12 19.5v-15M5.5 11 12 4.5l6.5 6.5",
  swap: "M20 11a8 8 0 0 0-14.3-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14.3 4L20 15M20 20v-5h-5",
};

/** The three wallet actions, drawn with one line weight so they read as a set. */
export function ActionIcon({ kind }: { kind: keyof typeof PATHS }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path className="mv" style={MOVES[kind] as CSSProperties} d={PATHS[kind]} />
    </svg>
  );
}
