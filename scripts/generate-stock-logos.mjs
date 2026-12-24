// Saves the logo address of every listed stock to lib/stock-logos.json, so search results show one at once.
// Run it again when new stocks are listed: node scripts/generate-stock-logos.mjs
// CoinGecko without a key allows few requests a minute; a refused request is asked again after a pause.
import { readFile, writeFile } from "node:fs/promises";

const API = "https://api.coingecko.com/api/v3";
const OUT = new URL("../lib/stock-logos.json", import.meta.url);
/** Pictures that show the token's issuer, or nothing, instead of the company. */
const NOT_A_LOGO = /dinari-logo|missing_/;
/** How issuers name a stock's token: the end of its id, and its symbol made from the ticker. */
const ISSUERS = [
  [/-xstock$/, (t) => `${t}x`],
  [/-ondo-tokenized-stock$/, (t) => `${t}on`],
  [/-bstocks?$/, (t) => `${t}b`],
  [/-coinbase-tokenized-stock$/, (t) => `${t}c`],
  [/-stove-tokenized-stock$/, (t) => `${t}s`],
  [/-rstock$/, (t) => `r${t}`],
];

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function get(path) {
  for (let turn = 0; turn < 6; turn++) {
    const res = await fetch(API + path, { signal: AbortSignal.timeout(20_000) });
    if (res.ok) return res.json();
    if (res.status !== 429) throw new Error(`${path.slice(0, 60)}: ${res.status}`);
    await wait(20_000);
  }
  throw new Error("CoinGecko keeps refusing. Try again in a few minutes.");
}

const batches = (list, size) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size));
const firstWord = (name) =>
  name
    .toLowerCase()
    .replace(/^the /, "")
    .match(/[a-z0-9]+/)?.[0];

const logos = JSON.parse(await readFile(OUT, "utf8").catch(() => "{}"));
const stocks = (await get("/rwas/list")).filter((r) => r.asset_type === "stock");
const save = () => {
  const sorted = Object.entries(logos).sort(([a], [b]) => (a < b ? -1 : 1));
  return writeFile(OUT, JSON.stringify(Object.fromEntries(sorted), null, 2) + "\n");
};
const missing = () => stocks.filter((s) => !logos[s.id]);

for (const some of batches(missing(), 200)) {
  const rows = await get(`/rwas/markets?per_page=250&ids=${some.map((s) => s.id).join(",")}`);
  for (const { id, image } of rows) if (image && !NOT_A_LOGO.test(image)) logos[id] = image;
  await wait(2500);
}

// Rarely traded stocks are not in that answer, but their tokens have a picture. The ticker and the name must both
// agree, because the same ticker is another company on another exchange.
const coins = await get("/coins/list");
const tokenOf = new Map();
for (const s of missing())
  for (const c of coins) {
    const fits = ISSUERS.some(([id, symbol]) => id.test(c.id) && symbol(s.symbol.toLowerCase()) === c.symbol);
    if (fits && firstWord(c.name) === firstWord(s.name)) tokenOf.set(c.id, s.id);
  }
for (const ids of batches([...tokenOf.keys()], 150)) {
  const rows = await get(`/coins/markets?vs_currency=usd&per_page=250&ids=${ids.join(",")}`);
  for (const { id, image } of rows) if (image && !NOT_A_LOGO.test(image)) logos[tokenOf.get(id)] ??= image;
  await wait(2500);
}

await save();

// The rest one by one, which takes minutes; what is already found is saved above.
for (const { id } of missing()) {
  const image = (await get(`/rwas/${id}`).catch(() => null))?.image?.large;
  if (image && !NOT_A_LOGO.test(image)) logos[id] = image;
  await wait(2200);
}
await save();
const left = missing();
console.log(
  `${stocks.length - left.length} of ${stocks.length} stocks have a logo (${tokenOf.size} tokens asked).`,
);
console.log(`Without: ${left.map((s) => `${s.id}:${s.symbol}`).join(" ")}`);
