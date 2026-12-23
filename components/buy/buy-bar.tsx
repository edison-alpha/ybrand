"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Bought } from "@/components/buy/bought";
import { HoldButton } from "@/components/buy/hold-button";
import { GoogleButton } from "@/components/wallet/google-button";
import { useSession } from "@/components/wallet/session-context";
import { useTransaction } from "@/components/wallet/use-transaction";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Modal, WaitState } from "@/components/ui/modal";
import { RollingNumber } from "@/components/ui/rolling-number";
import { MAX_USD, MIN_USD, parseUsd } from "@/lib/amount";
import { api } from "@/lib/api";
import { START, useLocalText } from "@/lib/hooks/use-local-flag";
import { compactAmount, money } from "@/lib/format";

type Props = { brand: string; name: string; image: string | null; issuer: string; sharePrice: number | null };

/** The buy button at the bottom of a company page, and the sheet it opens. */
export function BuyBar(p: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <div className="glass-clear fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-30 w-[min(608px,calc(100vw-32px))] -translate-x-1/2 rounded-full p-1.5">
        <Button variant="primary" wide className="rounded-full" onClick={() => setOpen(true)}>
          Buy {p.name} from ${MIN_USD}
        </Button>
      </div>
      {open && (
        <Modal onClose={() => setOpen(false)} locked={busy} labelledBy="buy-title" glass>
          <Sheet {...p} onBusy={setBusy} />
        </Modal>
      )}
    </>
  );
}

function Sheet({ brand, name, image, issuer, sharePrice, onBusy }: Props & { onBusy: (b: boolean) => void }) {
  const session = useSession();
  const [start] = useLocalText(START);
  const [typed, setText] = useState<string | null>(null);
  const text = typed ?? (start || "5");
  const { step, error, setError, run } = useTransaction(onBusy);
  const wallet = session.address;
  const cash = useQuery({
    queryKey: ["holdings", wallet],
    queryFn: () => api.holdings(wallet!),
    enabled: !!wallet,
  }).data?.usdc;

  const usd = parseUsd(text);
  const shares = usd != null && sharePrice ? compactAmount(usd / sharePrice) : null;
  const short = usd != null && cash != null && cash < usd;

  if (step.at === "busy")
    return (
      <div role="status">
        <h2 id="buy-title" className="sr-only">
          Buying {name}
        </h2>
        <WaitState title={`Buying ${name}`} hint="This takes a few seconds." />
      </div>
    );

  if (step.at === "done")
    return <Bought brand={brand} name={name} image={image} signature={step.signature} />;

  return (
    // Enter in the amount field must not spend money, so sending the form does nothing.
    <form onSubmit={(e) => e.preventDefault()}>
      <h2 id="buy-title" className="text-center text-[17px] font-semibold">
        Buy {name}
      </h2>
      <AmountField
        value={text}
        onChange={(v) => {
          setText(v);
          setError(null);
        }}
      />
      <p className="mt-2 min-h-6 text-center text-t2">
        {usd == null ? (
          `Enter an amount from ${MIN_USD} to ${MAX_USD.toLocaleString("en-US")}.`
        ) : shares ? (
          <>
            <span className="sr-only">{shares} shares</span>
            <span aria-hidden className="inline-flex items-center gap-1">
              About <RollingNumber value={shares} /> {usd / sharePrice! < 1 ? "of a share" : "shares"}
            </span>
          </>
        ) : null}
      </p>

      <div className="mt-4 flex justify-center gap-2">
        {["1", "5", "20", "100"].map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={text === v}
            onClick={() => {
              setText(v);
              setError(null);
            }}
            className="h-11 min-w-16 rounded-full bg-s2 px-4 font-semibold transition active:scale-95 aria-pressed:bg-ac aria-pressed:text-acink"
          >
            ${v}
          </button>
        ))}
      </div>

      <dl className="mt-6 grid grid-cols-[1fr_auto] gap-y-2 text-[15px]">
        <dt className="text-t2">Network fee</dt>
        <dd className="text-right">ybrand pays it</dd>
        {wallet && (
          <>
            <dt className="text-t2">Your USDC</dt>
            <dd className="text-right tabular-nums">{cash == null ? "Checking" : money(cash)}</dd>
          </>
        )}
      </dl>

      {error && (
        <p role="alert" className="mt-4 text-center text-neg">
          {error}
        </p>
      )}

      <div className="mt-5">
        {!wallet ? (
          <GoogleButton label="Sign in with Google to buy" onError={setError} />
        ) : short ? (
          <Link
            href="/yours"
            className="grid h-13 w-full place-items-center rounded-full bg-ac text-base font-semibold text-acink"
          >
            Add USDC first
          </Link>
        ) : (
          <HoldButton
            label={usd == null ? "Buy" : `Hold to buy ${money(usd, usd % 1 ? 2 : 0)}`}
            disabled={usd == null}
            onDone={() =>
              usd && void run((wallet, token) => api.order({ from: "usdc", to: brand, usd, wallet }, token))
            }
          />
        )}
      </div>
      <p className="mt-4 text-center text-[13px] leading-relaxed text-t2">
        You get a token issued by {issuer} that follows the share price. It has no voting rights, its price
        can fall, and it isn&apos;t offered to people in the US and some other countries.{" "}
        <Link href="/about" className="underline">
          How it works
        </Link>
      </p>
    </form>
  );
}
