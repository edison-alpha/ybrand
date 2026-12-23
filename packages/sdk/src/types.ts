// Written by ybrand-backend (crates/ybrand-core/examples/sdk_types.rs). Change the Rust types, not this.

/**
 * A price with its move today, for lists.
 */
export type Market = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number | null;
  /**
   * Percent over the last 24 hours.
   */
  change: number | null;
};

export type SearchHit = { id: string; name: string; symbol: string };

/**
 * One company. A figure CoinGecko does not have is null.
 */
export type Brand = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  price: number | null;
  /**
   * Lowest price in the last 24 hours.
   */
  low: number | null;
  /**
   * Highest price in the last 24 hours.
   */
  high: number | null;
  /**
   * Dollars traded in the last 24 hours.
   */
  volume: number | null;
  marketCap: number | null;
};

/**
 * Time in milliseconds, then the price in dollars.
 */
export type Point = [number, number];

/**
 * A verified Solana token of a company.
 */
export type Token = { mint: string; symbol: string; issuer: string; price: number | null; holders: number };

/**
 * What a $100 buy gives up in price difference, as a share (0.002 = 0.2%). Null when nobody fills it fairly right now.
 */
export type Cost = { cost: number | null };

/**
 * Two sentences on what the company does, or null when nothing reliable is known.
 */
export type About = { text: string | null };

export type NewsItem = { title: string; url: string; source: string | null; postedAt: string };

export type Holding = {
  mint: string;
  /**
   * The company's id, or null when it is not on CoinGecko's list.
   */
  brand: string | null;
  name: string;
  icon: string | null;
  shares: number;
  usd: number | null;
};

export type Holdings = { usdc: number; stocks: Array<Holding> };

/**
 * Where something is in a photo, as shares of its width and height.
 */
export type Box = { x: number; y: number; w: number; h: number };

export type Found = {
  product: string | null;
  company: string;
  /**
   * Its shares trade nowhere, as far as the AI knows.
   */
  isPrivate: boolean;
  /**
   * One sentence about the product.
   */
  fact: string | null;
  box: Box | null;
  /**
   * Null when the stock is not available as a token. Then `similar` offers up to two companies that are.
   */
  brand: Market | null;
  /**
   * Logo from the brand's website as a data URL, for a company without a page here.
   */
  logo: string | null;
  similar: Array<Market>;
};

/**
 * `thing` says what the photo shows, for when there is no brand on it.
 */
export type ScanResult = { found: Array<Found>; thing: string | null };

/**
 * A base64 transaction for the person's wallet to sign. Send it back signed, with the same `requestId` and `ticket`.
 */
export type Prepared = { transaction: string; requestId: string; ticket: string };

export type Sent = { signature: string };
