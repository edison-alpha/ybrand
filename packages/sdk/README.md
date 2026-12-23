# @ybrand/sdk

Typed client for the [ybrand](https://www.paymom3nts.xyz) API. No dependencies.

```ts
import { ApiError, createClient } from "@ybrand/sdk";

const ybrand = createClient({ baseUrl: "https://api.paymom3nts.xyz" });

const brands = await ybrand.markets();
const nike = await ybrand.brand("nike");
const { found } = await ybrand.scan(jpegDataUrl);
```

## Trading

`order` or `transfer` prepares a transaction, the person's wallet signs it, and `submit` sends it. `token` is the
person's ybrand sign-in (a Privy access token).

```ts
const prepared = await ybrand.order({ from: "usdc", to: "nike", usd: 5, wallet }, token);
const transaction = await signWithWallet(prepared.transaction); // base64 in, base64 out
const { signature } = await ybrand.submit({ ...prepared, transaction }, token);
```

## Errors

A failure throws an `ApiError` with a `status` and a `message` that is ready to show. After `submit`, status 0 or 504
means the outcome is unknown: check the wallet before trying again.

The API only answers web pages from addresses it knows. Calls from a server work from anywhere.
