/**
 * Weeks in a row with at least one real buy. A week, not a day: a small amount every week is how people save, and it
 * never pushes anyone to buy more often. The days are kept on the device as "2026-12-24", separated by commas.
 */
export type Streak = {
  /** Weeks in a row, up to this one, or up to last week while there is still time to buy. */
  weeks: number;
  best: number;
  /** Bought this week already. */
  done: boolean;
  /** Days left in this week, today included. */
  left: number;
  /** The last seven weeks, oldest first and this one last: bought or not. */
  recent: boolean[];
};

const DAY_MS = 86_400_000;
const SHOWN = 7;
/** Two years of buying every day. */
const MAX_DAYS = 730;

/** Days since 1970 by the calendar on the wall, so a buy late in the evening counts for that day. */
const dayOf = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS;
/** Weeks start on Monday; 1 January 1970 was a Thursday. */
const weekOf = (day: number): number => Math.floor((day + 3) / 7);

function days(text: string): number[] {
  return text
    .split(",")
    .map((d) => Date.parse(`${d}T00:00:00Z`) / DAY_MS)
    .filter(Number.isInteger);
}

/** The stored days with this one added. */
export function addDay(text: string, now: Date): string {
  const all = new Set([...days(text), dayOf(now)]);
  return [...all]
    .sort((a, b) => a - b)
    .slice(-MAX_DAYS)
    .map((d) => new Date(d * DAY_MS).toISOString().slice(0, 10))
    .join();
}

export function streakOf(text: string, now: Date): Streak {
  const today = dayOf(now);
  const week = weekOf(today);
  const bought = new Set(days(text).map(weekOf));
  const upTo = (last: number) => {
    let n = 0;
    while (bought.has(last - n)) n++;
    return n;
  };
  const done = bought.has(week);
  return {
    weeks: upTo(done ? week : week - 1),
    best: Math.max(0, ...[...bought].map(upTo)),
    done,
    left: 7 - ((today + 3) % 7),
    recent: Array.from({ length: SHOWN }, (_, i) => bought.has(week - SHOWN + 1 + i)),
  };
}
