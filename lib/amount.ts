export const MIN_USD = 1;
export const MAX_USD = 10_000;

/** What a person typed as dollars, or null when it is not a usable amount. */
export function parseUsd(text: string): number | null {
  if (!/^\d{1,6}(\.\d{0,2})?$/.test(text)) return null;
  const n = Number(text);
  return n >= MIN_USD && n <= MAX_USD ? n : null;
}
