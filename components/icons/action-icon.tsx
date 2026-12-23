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
      <path d={PATHS[kind]} />
    </svg>
  );
}
