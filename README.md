# ybrand

Be more than a customer. Scan something you use, see the company behind it and own a piece from $1.

## Run

```sh
bun install
cp .env.example .env
bun run dev     # http://localhost:3200
bun run check   # types and tests
```

Browsing and scanning work with an empty `.env`. Google sign-in needs `NEXT_PUBLIC_PRIVY_APP_ID`, with Google and Solana
enabled in the Privy dashboard.

The camera only opens on `localhost` or https. On a phone over plain http, use the photo button instead.

## Parts

- `app`, `components`, `lib`: the Next.js app. It holds no secret keys.
- `packages/sdk`: `@ybrand/sdk`, the typed client for the API. Its types are written from the backend's Rust types, so
  don't edit `src/types.ts` by hand.
- The backend is a Rust server of its own at `https://api.paymom3nts.xyz`. It reads prices, recognises photos, prepares
  trades and pays the network fee.

`lib/api.ts` decides which backend is used. The backend only answers pages from the addresses in its `ALLOWED_ORIGINS`,
so a new domain has to be added there. In development the browser goes through `/dev-api`, which works from a phone too.

## How a buy works

1. `api.order` checks the sign-in and the balance, and returns a transaction with a ticket.
2. The person's Privy wallet signs it. No pop-up.
3. `api.submit` checks the ticket, adds the fee wallet's signature and sends it.

## Deploy

On Vercel, set `NEXT_PUBLIC_PRIVY_APP_ID` and `NEXT_PUBLIC_SITE_URL`. `vercel.json` runs the pages in Singapore, next to
the backend.

Token issuers do not serve the US and some other countries. The app says so but does not block anyone.
