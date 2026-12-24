import type {
  About,
  Brief,
  Brand,
  Cost,
  Holdings,
  Market,
  NewsItem,
  Point,
  Prepared,
  Receipt,
  ScanResult,
  SearchHit,
  Sent,
  Token,
} from "./types.ts";

export type * from "./types.ts";

/** The API said no, or did not answer. `message` is ready to show to a person. */
export class ApiError extends Error {
  /** HTTP status, or 0 when there was no answer at all. */
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** `from` is "usdc" or the mint of a stock the wallet holds, `to` is "usdc" or a company's id. `all` empties `from`. */
export type NewOrder = { from: string; to: string; usd: number; all?: boolean; wallet: string };
/** Sends USDC to another Solana wallet. `all` sends the whole balance. */
export type NewTransfer = { to: string; usd: number; all?: boolean; wallet: string };

export type Options = {
  /** Such as https://api.paymom3nts.xyz, without a slash at the end. */
  baseUrl: string;
  /** Added to every request, for example `{ cache: "no-store" }`. */
  init?: RequestInit;
};

const SECOND = 1000;

/**
 * Every endpoint of the ybrand API. Trading takes three steps: `order` or `transfer` prepares a transaction, the
 * person's wallet signs it, `submit` sends it. `token` is the Privy access token of the signed-in person.
 */
export function createClient({ baseUrl, init }: Options) {
  async function call<T>(
    path: string,
    { body, token, wait = 15 }: { body?: unknown; token?: string | null; wait?: number } = {},
  ): Promise<T> {
    const headers = new Headers(init?.headers);
    if (body) headers.set("content-type", "application/json");
    if (token) headers.set("authorization", `Bearer ${token}`);
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        ...init,
        method: body ? "POST" : "GET",
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(wait * SECOND),
      });
    } catch (e) {
      const slow = e instanceof DOMException && e.name === "TimeoutError";
      throw new ApiError(0, slow ? "That took too long. Try again." : "You seem to be offline. Try again.");
    }
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (!res.ok || !data) throw new ApiError(res.status, data?.error ?? "Something went wrong. Try again.");
    return data;
  }
  const brand = (id: string, part = "") => `/v1/brands/${encodeURIComponent(id)}${part}`;

  return {
    /** Which parts of the API are switched on. */
    health: () => call<{ ok: boolean; scan: boolean; signIn: boolean; trading: boolean }>("/health"),
    /** The companies on the home screen, with price and logo. */
    markets: () => call<Market[]>("/v1/markets"),
    /** Every company with a token, by name or ticker. */
    search: (q: string) => call<SearchHit[]>(`/v1/search?q=${encodeURIComponent(q)}`),

    /** Throws an ApiError with status 404 for an unknown company. */
    brand: (id: string) => call<Brand>(brand(id)),
    /** One year of daily prices. */
    chart: (id: string) => call<Point[]>(brand(id, "/chart")),
    /** The last 24 hours, a price every five minutes. */
    day: (id: string) => call<Point[]>(brand(id, "/day")),
    /** Its tokens on Solana, the most liquid one first. Empty when it cannot be bought. */
    tokens: (id: string) => call<Token[]>(brand(id, "/tokens")),
    cost: (id: string) => call<Cost>(brand(id, "/cost"), { wait: 25 }),
    about: (id: string) => call<About>(brand(id, "/about"), { wait: 35 }),
    news: (id: string) => call<NewsItem[]>(brand(id, "/news")),
    /** What that news comes down to, in two sentences by AI. */
    brief: (id: string) => call<Brief>(brand(id, "/brief"), { wait: 45 }),

    /** `image` is a JPEG as a data URL, below 2 MB. */
    scan: (image: string) => call<ScanResult>("/v1/scan", { body: { image }, wait: 50 }),

    /** Reads a shop receipt: its items and the companies behind them. The same kind of `image`, but larger. */
    receipt: (image: string) => call<Receipt>("/v1/receipts", { body: { image }, wait: 85 }),

    /** What a wallet holds and what it is worth now. */
    holdings: (owner: string) => call<Holdings>(`/v1/holdings?owner=${encodeURIComponent(owner)}`),
    order: (body: NewOrder, token: string | null) => call<Prepared>("/v1/orders", { body, token, wait: 40 }),
    transfer: (body: NewTransfer, token: string | null) =>
      call<Prepared>("/v1/transfers", { body, token, wait: 25 }),
    /**
     * Sends what the person signed. A failure with status 0 or 504 means the outcome is unknown: the money may still
     * move, so never tell the person that nothing happened.
     */
    submit: async (body: Prepared, token: string | null): Promise<Sent> => {
      try {
        return await call<Sent>("/v1/transactions", { body, token, wait: 90 });
      } catch (e) {
        if (e instanceof ApiError && e.status === 0)
          throw new ApiError(0, "We lost track of this one. Check your wallet before you try again.");
        throw e;
      }
    },
  };
}

export type Client = ReturnType<typeof createClient>;
