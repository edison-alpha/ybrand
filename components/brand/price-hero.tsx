"use client";

import { useMemo, useState } from "react";
import { LineChart } from "@/components/charts/line-chart";
import { RollingNumber } from "@/components/ui/rolling-number";
import { money, pct, price } from "@/lib/format";

const DAY_MS = 86_400_000;
const DAY = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const RANGES = [
  { key: "1W", days: 7, words: "past week" },
  { key: "1M", days: 30, words: "past month" },
  { key: "3M", days: 91, words: "past 3 months" },
  { key: "1Y", days: 366, words: "past year" },
] as const;

/** The big price on its own, for while the history loads or when it is missing. */
export function BigPrice({ value }: { value: number | null }) {
  if (value == null) return <p className="text-[20px] text-t2">No price right now</p>;
  const text = price(value);
  return (
    <p className="flex text-[52px] leading-none lg:text-[68px] font-bold tracking-tight">
      <span className="sr-only">{text} a share</span>
      <RollingNumber value={text} />
    </p>
  );
}

/**
 * Price first: the figure, how it moved over the chosen range, then the chart across the whole screen. Sliding a
 * finger along the line rolls the price to that day. Every range is cut from the one year already loaded.
 */
export function PriceHero({
  points,
  now,
  name,
}: {
  points: [number, number][];
  now: number | null;
  name: string;
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[3]);
  const [at, setAt] = useState<number | null>(null);
  const end = points.at(-1)![0];
  const cut = useMemo(() => {
    const some = points.filter((p) => p[0] >= end - range.days * DAY_MS);
    return some.length > 1 ? some : points.slice(-2);
  }, [points, end, range]);
  const values = useMemo(() => cut.map((p) => p[1]), [cut]);

  const first = cut[0]!;
  const picked = at == null ? undefined : cut[at];
  const shown = picked?.[1] ?? now ?? cut.at(-1)![1];
  const change = (shown / first[1] - 1) * 100;
  // A stock that joined less than a year ago has a shorter line, so name its first day instead of "past year".
  const short = range.days > 300 && end - first[0] < 350 * DAY_MS;
  const words = picked ? DAY.format(picked[0]) : short ? `since ${DAY.format(first[0])}` : range.words;
  const down = change < 0;

  return (
    <div>
      <BigPrice value={shown} />
      <p className="mt-2 text-[17px] font-semibold tabular-nums">
        <span className={down ? "text-neg" : "text-pos"}>
          {down ? "-" : "+"}
          {money(Math.abs(shown - first[1]))} ({pct(change, 1)})
        </span>{" "}
        <span className="font-normal text-t2">{words}</span>
      </p>
      <div className="relative -mx-5 mt-4 h-48 touch-pan-y lg:mx-0 lg:mt-6 lg:h-76">
        <LineChart
          data={values}
          color={down && !picked ? "var(--neg)" : "var(--pos)"}
          onPick={setAt}
          label={`${name} share price, ${range.words}: from ${price(first[1])} to ${price(values.at(-1)!)}`}
        />
      </div>
      <div
        role="radiogroup"
        aria-label="Chart range"
        className="mt-4 grid grid-cols-4 gap-1.5 lg:mt-6 lg:max-w-90"
      >
        {RANGES.map((r) => (
          <button
            key={r.key}
            type="button"
            role="radio"
            aria-checked={r === range}
            aria-label={r.words}
            onClick={() => {
              setAt(null);
              setRange(r);
            }}
            className="h-11 rounded-full text-[15px] font-semibold text-t2 transition hover:text-t1 active:scale-95 aria-checked:bg-t1 aria-checked:text-bg"
          >
            {r.key}
          </button>
        ))}
      </div>
    </div>
  );
}
