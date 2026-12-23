import { createClient } from "@ybrand/sdk";

/** The ybrand backend, a Rust server of its own. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "https://api.paymom3nts.xyz";

/**
 * The backend only answers pages of this app's own address. A phone on the same Wi-Fi opens the dev server through an
 * address it doesn't know, so in development the browser goes through /dev-api, which next.config.ts passes on.
 */
const throughDev = process.env.NODE_ENV === "development" && typeof window !== "undefined";

export const api = createClient({ baseUrl: throughDev ? "/dev-api" : API_URL, init: { cache: "no-store" } });

export const messageOf = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong.");
