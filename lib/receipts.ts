import type { Market, Receipt } from "@ybrand/sdk";

/**
 * How one buy of a basket went. "waiting" was never sent, "failed" moved no money, and "unknown" may still have moved
 * it, so that one is never tried again by itself.
 */
export type Buy = {
  brand: string;
  name: string;
  image: string | null;
  usd: number;
  state: "waiting" | "failed" | "unknown" | "done";
  signature: string | null;
  error: string | null;
};

/** A receipt on the shelf. Kept on the device without its photo. */
export type SavedReceipt = Receipt & {
  id: string;
  /** What the person said about an item: in or out of the basket. By its place in `items`. */
  answers: Record<number, boolean>;
  buys: Buy[];
  /** When the basket was bought, in milliseconds. */
  boughtAt: number | null;
  /** Bought with pretend money. */
  practice: boolean;
};

const MAX_RECEIPTS = 30;
/** From here on an item counts without asking. */
const SURE = 0.7;
/** The smallest buy, in cents. */
export const MIN_CENTS = 100;
/** Most that receipts may spend in one day, in dollars: shopping is a habit, and this should not run away. */
export const DAY_LIMIT = 100;

export function parseReceipts(text: string): SavedReceipt[] {
  try {
    const all: unknown = JSON.parse(text || "[]");
    return Array.isArray(all) ? all.filter((r): r is SavedReceipt => Array.isArray(r?.items)) : [];
  } catch {
    return [];
  }
}

/** The same receipt scanned twice gets the same id. Without enough to tell it apart it counts as a new one. */
export function receiptId(r: Receipt): string {
  if (!r.store || !r.date || !r.total) return crypto.randomUUID();
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(`${r.store.toLowerCase()}|${r.date}|${r.total}`))
    hash = ((hash ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return hash.toString(36);
}

/** Puts a new receipt in front. One that is there already stays as it is, with what was bought from it. */
export function addReceipt(all: SavedReceipt[], r: Receipt, id: string): SavedReceipt[] {
  if (all.some((x) => x.id === id)) return all;
  return [{ ...r, id, answers: {}, buys: [], boughtAt: null, practice: false }, ...all].slice(
    0,
    MAX_RECEIPTS,
  );
}

export const changeReceipt = (
  all: SavedReceipt[],
  id: string,
  change: (r: SavedReceipt) => SavedReceipt,
): SavedReceipt[] => all.map((r) => (r.id === id ? change(r) : r));

type Judged = Pick<SavedReceipt, "items" | "answers">;

export const included = (r: Judged, i: number): boolean =>
  !!r.items[i]?.brand && (r.answers[i] ?? r.items[i]!.confidence >= SURE);

/** The AI had to guess, and nobody has said yet whether it guessed right. */
export const unsure = (r: Judged, i: number): boolean =>
  !!r.items[i]?.brand && r.answers[i] === undefined && r.items[i]!.confidence < SURE;

export type Group = { brand: Market; items: string[]; spent: number };

/** What was bought, by the company that gets the money, the most first. */
export function groupsOf(r: Judged): Group[] {
  const groups = new Map<string, Group>();
  r.items.forEach((item, i) => {
    if (!included(r, i)) return;
    const g = groups.get(item.brand!.id) ?? { brand: item.brand!, items: [], spent: 0 };
    g.items.push(item.name);
    g.spent += item.price ?? 0;
    groups.set(item.brand!.id, g);
  });
  const all = [...groups.values()];
  // A price that could not be read counts as the smallest one there is.
  const least = Math.min(...all.map((g) => g.spent).filter((s) => s > 0));
  return all
    .map((g) => ({ ...g, spent: g.spent || (Number.isFinite(least) ? least : 1) }))
    .sort((a, b) => b.spent - a.spent);
}

/**
 * Splits `cents` like the shopping was split. A part below the smallest buy goes to the company that got the most, and
 * its own company is left out.
 */
export function split(
  groups: Group[],
  cents: number,
): { lines: { group: Group; cents: number }[]; left: Group[] } {
  if (!groups.length || cents < MIN_CENTS) return { lines: [], left: groups };
  const all = groups.reduce((sum, g) => sum + g.spent, 0);
  const parts = groups.map((group) => ({ group, cents: Math.floor((cents * group.spent) / all) }));
  const lines = parts.filter((p, i) => i === 0 || p.cents >= MIN_CENTS);
  lines[0]!.cents = cents - lines.slice(1).reduce((sum, p) => sum + p.cents, 0);
  return { lines, left: parts.filter((p) => !lines.includes(p)).map((p) => p.group) };
}

/**
 * The change up to the next round amount, in cents: Rp10,000, $1, ¥100. Round is the first power of ten worth at least
 * half a dollar. Null when the total or the exchange rate is unknown.
 */
export function roundUp(r: Pick<Receipt, "total" | "usdRate">): number | null {
  if (!r.total || !r.usdRate) return null;
  let step = 1;
  while (step * r.usdRate < 0.5) step *= 10;
  const change = Math.ceil(r.total / step - 1e-9) * step - r.total;
  return Math.round(Math.max(0, change) * r.usdRate * 100);
}

/** Dollars that receipts have spent on the day of `now`. Buys with an unknown end count too. */
export function spentToday(all: SavedReceipt[], now: Date): number {
  const day = now.toDateString();
  return all
    .filter((r) => !r.practice && r.boughtAt && new Date(r.boughtAt).toDateString() === day)
    .flatMap((r) => r.buys)
    .filter((b) => b.state === "done" || b.state === "unknown")
    .reduce((sum, b) => sum + b.usd, 0);
}

/** The company that got the largest part of the money, and that part (0.4 = 40%). */
export function biggest(r: Pick<Receipt, "items">): { company: string; share: number } | null {
  const spent = new Map<string, number>();
  let all = 0;
  for (const { price, company, brand } of r.items) {
    if (!price) continue;
    all += price;
    const name = brand?.name ?? company;
    if (name) spent.set(name, (spent.get(name) ?? 0) + price);
  }
  const top = [...spent].sort((a, b) => b[1] - a[1])[0];
  return top ? { company: top[0], share: top[1] / all } : null;
}

/** Currencies whose smallest coin is a whole unit in practice. */
const NO_CENTS = /^(IDR|JPY|KRW|VND|CLP|COP)$/;

/** An amount in the receipt's own currency. */
export function inCurrency(amount: number, currency: string | null): string {
  const digits = Number.isInteger(amount) && NO_CENTS.test(currency ?? "") ? 0 : 2;
  const plain = { minimumFractionDigits: digits, maximumFractionDigits: digits };
  try {
    if (currency)
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        currencyDisplay: "narrowSymbol",
        ...plain,
      }).format(amount);
  } catch {
    // Not a currency the browser knows.
  }
  return new Intl.NumberFormat("en-US", plain).format(amount);
}

/** "24 December 2026" */
export const dayOf = (date: string): string => {
  const d = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};
