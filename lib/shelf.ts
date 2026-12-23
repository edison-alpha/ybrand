/** One brand on the shelf: found with the camera or bought. Kept on the device, never sent anywhere. */
export type ShelfItem = {
  /** The company's page here, or null when its stock is not available. */
  brand: string | null;
  name: string;
  /** What was in front of the camera, such as "Sprite can". */
  product: string | null;
  logo: string | null;
  fact: string | null;
};
export type ShelfView = ShelfItem & { usd: number | null };

/** Website logos are stored inside the item, so the number of items is what keeps localStorage within its limit. */
const MAX_ITEMS = 60;
const MAX_LOGO = 40_000;

export const shelfKey = (i: Pick<ShelfItem, "brand" | "name">): string =>
  i.brand ?? `name:${i.name.toLowerCase()}`;

export function parseShelf(text: string): ShelfItem[] {
  try {
    const items: unknown = JSON.parse(text || "[]");
    return Array.isArray(items) ? items.filter((i): i is ShelfItem => typeof i?.name === "string") : [];
  } catch {
    return [];
  }
}

/** Newest first, each company once. A new find keeps what the old entry knew and the new one does not. */
export function addTo(items: ShelfItem[], added: ShelfItem[]): ShelfItem[] {
  const fresh = added.map((a) => {
    const old = items.find((i) => shelfKey(i) === shelfKey(a));
    const logo = a.logo && a.logo.length <= MAX_LOGO ? a.logo : null;
    return {
      ...a,
      logo: logo ?? old?.logo ?? null,
      product: a.product ?? old?.product ?? null,
      fact: a.fact ?? old?.fact ?? null,
    };
  });
  const keys = new Set(fresh.map(shelfKey));
  return [...fresh, ...items.filter((i) => !keys.has(shelfKey(i)))].slice(0, MAX_ITEMS);
}

/** The shelf as shown: what is owned first, including stocks that were bought without ever being scanned. */
export function viewShelf(
  items: ShelfItem[],
  stocks: { brand: string | null; name: string; icon: string | null; usd: number | null }[],
): ShelfView[] {
  const owned = new Map<string, ShelfView>();
  for (const s of stocks) {
    const key = shelfKey(s);
    const known = items.find((i) => shelfKey(i) === key);
    const before = owned.get(key);
    owned.set(key, {
      brand: s.brand,
      name: known?.name ?? s.name,
      product: known?.product ?? null,
      logo: known?.logo ?? s.icon,
      fact: known?.fact ?? null,
      usd: (before?.usd ?? 0) + (s.usd ?? 0),
    });
  }
  return [
    ...owned.values(),
    ...items.filter((i) => !owned.has(shelfKey(i))).map((i) => ({ ...i, usd: null })),
  ];
}
