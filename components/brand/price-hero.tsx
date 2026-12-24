"use client";

import { useQuery } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { LineChart } from "@/components/charts/line-chart";
import { Change } from "@/components/ui/change";
import { RollingNumber } from "@/components/ui/rolling-number";
import { api } from "@/lib/api";
import { clockTime, money, pct, price } from "@/lib/format";

const DAY_MS = 86_400_000;
const DAY = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const RANGES = [
  { key: "1D", days: 1, words: "past day" },
  { key: "1W", days: 7, words: "past week" },
  { key: "1M", days: 30, words: "past month" },
  { key: "3M", days: 91, words: "past 3 months" },
  { key: "1Y", days: 366, words: "past year" },
] as const;

/** What the chart is pointing at. The price stands on the hills and the chart below them, so they share it here. */
type Shown = { price: number; from: number; words: string };
const ShownContext = createContext<{ shown: Shown | null; show: (s: Shown | null) => void }>({
  shown: null,
  show: () => undefined,
});

export function PriceRoom({ children }: { children: ReactNode }) {
  const [shown, show] = useState<Shown | null>(null);
  const both = useMemo(() => ({ shown, show }), [shown]);
  return <ShownContext.Provider value={both}>{children}</ShownContext.Provider>;
}

/** The big figure and how it moved over the chosen range. Before the history is there, only today's price. */
export function LivePrice({ now }: { now: number | null }) {
  const { shown } = useContext(ShownContext);
  const value = shown?.price ?? now;
  if (value == null) return <p className="min-h-24 text-[20px]">No price right now</p>;
  const text = price(value);
  const change = shown && shown.price - shown.from;
  return (
    <div className="min-h-24 lg:min-h-28">
      <p className="flex text-[60px] leading-none font-extrabold tracking-[-0.045em] max-lg:justify-center lg:text-[76px]">
        <span className="sr-only">{text} a share</span>
        <RollingNumber value={text} />
      </p>
      {shown && change != null && (
        <p className="mt-2.5 text-[16px] font-semibold tabular-nums lg:text-[18px]">
          <Change percent={(shown.price / shown.from - 1) * 100}>
            {change < 0 ? "-" : "+"}
            {money(Math.abs(change))} ({pct((shown.price / shown.from - 1) * 100, 1)})
          </Change>{" "}
          <span className="ml-1 font-medium opacity-90">{shown.words}</span>
        </p>
      )}
    </div>
  );
}

/**
 * The chart in the company's colour. Sliding a finger along the line rolls the price above to that day. The day has
 * prices of its own, asked for when it is chosen; every other range is cut from the one year already loaded.
 */
export function PriceChart({
  id,
  points,
  now,
  name,
  surface,
}: {
  id: string;
  points: [number, number][];
  now: number | null;
  name: string;
  surface: CSSProperties | undefined;
}) {
  const { show } = useContext(ShownContext);
  const [chosen, setRange] = useState<(typeof RANGES)[number]>(RANGES[4]);
  /** What stays on screen while the day is loading, or when it doesn't come. */
  const [before, setBefore] = useState<(typeof RANGES)[number]>(RANGES[4]);
  const daily = chosen.days === 1;
  const day = useQuery({
    queryKey: ["day", id],
    queryFn: () => api.day(id),
    enabled: daily,
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
  const today = daily && day.data && day.data.length > 1 ? day.data : null;
  const range = daily && !today ? before : chosen;
  const [at, setAt] = useState<number | null>(null);
  const end = points.at(-1)![0];
  const cut = useMemo(() => {
    if (today) return today;
    const some = points.filter((p) => p[0] >= end - range.days * DAY_MS);
    return some.length > 1 ? some : points.slice(-2);
  }, [points, end, range, today]);
  const values = useMemo(() => cut.map((p) => p[1]), [cut]);

  const first = cut[0]!;
  const picked = at == null ? undefined : cut[at];
  const value = picked?.[1] ?? now ?? cut.at(-1)![1];
  // A stock that joined less than a year ago has a shorter line, so name its first day instead of "past year".
  const short = range.days > 300 && end - first[0] < 350 * DAY_MS;
  const words = picked
    ? today
      ? clockTime(picked[0])
      : DAY.format(picked[0])
    : short
      ? `since ${DAY.format(first[0])}`
      : range.words;
  const from = first[1];
  useEffect(() => show({ price: value, from, words }), [show, value, from, words]);
  useEffect(() => () => show(null), [show]);

  return (
    <section
      aria-label="Price history"
      style={surface}
      className="puff overflow-hidden rounded-[32px] bg-s1 pt-4 pb-4 text-t1 lg:rounded-[40px] lg:pt-6 lg:pb-6"
    >
      <div
        className={`relative h-48 touch-pan-y transition-opacity lg:h-76 ${daily && day.isPending ? "opacity-45" : ""}`}
      >
        <LineChart
          data={values}
          color={value < from && !picked ? "var(--neg)" : "var(--pos)"}
          onPick={setAt}
          label={`${name} share price, ${range.words}: from ${price(from)} to ${price(values.at(-1)!)}`}
        />
      </div>
      {daily && !today && !day.isPending && (
        <p role="status" className="px-4 pt-3 text-[14px] lg:px-6">
          The past day didn&apos;t load. This is the {range.words}.
        </p>
      )}
      <div
        role="radiogroup"
        aria-label="Chart range"
        className="mt-4 grid grid-cols-5 gap-1.5 px-4 lg:mt-6 lg:max-w-120 lg:px-6"
      >
        {RANGES.map((r) => (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={r === chosen}
            aria-label={r.words}
            onClick={() => {
              setAt(null);
              if (r.days > 1) setBefore(r);
              setRange(r);
            }}
            className="h-11 rounded-full text-[15px] font-semibold text-t2 transition hover:text-t1 active:scale-95 aria-checked:bg-t1 aria-checked:text-bg"
          >
            {r.key}
          </button>
        ))}
      </div>
    </section>
  );
}
