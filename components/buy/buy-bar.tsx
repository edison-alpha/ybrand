"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { Bought } from "@/components/buy/bought";
import { AMOUNTS, BuyButton } from "@/components/buy/buy-button";
import { HoldButton } from "@/components/buy/hold-button";
import { GoogleButton } from "@/components/wallet/google-button";
import { useSession } from "@/components/wallet/session-context";
import { useTransaction } from "@/components/wallet/use-transaction";
import { AmountDial } from "@/components/ui/amount-dial";
import { AmountField } from "@/components/ui/amount-field";
import { Card } from "@/components/ui/card";
import { CloseButton, DismissContext, Modal, WaitState } from "@/components/ui/modal";
import { RollingNumber } from "@/components/ui/rolling-number";
import { MAX_USD, MIN_USD, parseUsd } from "@/lib/amount";
import { api } from "@/lib/api";
import { DEFAULT_START, START, useLocalText } from "@/lib/hooks/use-local-flag";
import { compactAmount, money } from "@/lib/format";

type Props = { brand: string; name: string; image: string | null; issuer: string; sharePrice: number | null };

const AMOUNT =
  "h-12 rounded-full bg-s2 text-[15px] font-semibold transition active:scale-95 aria-pressed:bg-ac aria-pressed:text-acink";

/** The buy button at the bottom of a company page, and the sheet it opens. */
export function BuyBar(p: Props) {
  const [start] = useLocalText(START);
  // The amount the sheet opens with, or null while it is closed.
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const title = useId();
  return (
    <>
      <div className="glass-clear fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-30 w-[min(608px,calc(100vw-32px))] -translate-x-1/2 rounded-full p-1.5 lg:hidden">
        <BuyButton name={p.name} start={start || String(DEFAULT_START)} onOpen={setOpen} />
      </div>
      {open && (
        <Modal onClose={() => setOpen(null)} locked={busy} labelledBy={title} glass>
          <Sheet {...p} title={title} first={open} onBusy={setBusy} />
        </Modal>
      )}
    </>
  );
}

/** The same form, always open beside the company on a computer. Closing its result starts a new buy. */
export function BuyPanel(p: Props) {
  const [turn, setTurn] = useState(0);
  const title = useId();
  return (
    <Card aria-labelledby={title} className="bg-s1 p-6">
      <DismissContext.Provider value={() => setTurn((n) => n + 1)}>
        <Sheet key={turn} {...p} title={title} beside />
      </DismissContext.Provider>
    </Card>
  );
}

function Sheet({
  brand,
  name,
  image,
  issuer,
  sharePrice,
  title,
  first,
  beside,
  onBusy,
}: Props & { title: string; first?: string; beside?: boolean; onBusy?: (b: boolean) => void }) {
  const session = useSession();
  const [start] = useLocalText(START);
  const [typed, setText] = useState<string | null>(first ?? null);
  const text = typed ?? (start || String(DEFAULT_START));
  // The mouse on the dial or one of the amounts shows it above, before anything is chosen.
  const [hover, setHover] = useState<string | null>(null);
  const big = hover ?? text;
  const field = useRef<HTMLInputElement>(null);
  const { step, error, setError, run } = useTransaction(onBusy);
  const wallet = session.address;
  const cash = useQuery({
    queryKey: ["holdings", wallet],
    queryFn: () => api.holdings(wallet!),
    enabled: !!wallet,
  }).data?.usdc;

  const usd = parseUsd(big);
  const shares = usd != null && sharePrice ? compactAmount(usd / sharePrice) : null;
  const short = usd != null && cash != null && cash < usd;

  if (step.at === "busy")
    return (
      <div role="status">
        <h2 id={title} className="sr-only">
          Buying {name}
        </h2>
        <WaitState title={`Buying ${name}`} hint="This takes a few seconds." />
      </div>
    );

  if (step.at === "done")
    return <Bought titleId={title} brand={brand} name={name} image={image} signature={step.signature} />;

  return (
    // Enter in the amount field must not spend money, so sending the form does nothing.
    <form onSubmit={(e) => e.preventDefault()}>
      <div className="relative">
        <h2 id={title} className="px-11 text-center text-[17px] font-semibold">
          Buy {name}
        </h2>
        {!beside && (
          <span className="absolute -top-2.5 -right-2">
            <CloseButton />
          </span>
        )}
      </div>
      <AmountField
        // Beside the page the form is there from the start, and must not take the focus from the rest.
        autoFocus={!beside}
        field={field}
        value={big}
        onChange={(v) => {
          setHover(null);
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

      <AmountDial
        className="mt-1 -mb-1 h-16"
        label="Amount in dollars, on a dial"
        value={Number(big) || 0}
        onPreview={(n) => setHover(n == null ? null : String(n))}
        onChange={(n) => {
          setText(String(n));
          setError(null);
        }}
      />

      <div className="mt-4 grid grid-cols-5 gap-1.5">
        {AMOUNTS.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={text === v}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHover(v)}
            onPointerLeave={() => setHover(null)}
            onClick={() => {
              setText(v);
              setError(null);
            }}
            className={AMOUNT}
          >
            ${v}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={!AMOUNTS.includes(text)}
          aria-label="Type another amount"
          onClick={() => {
            if (AMOUNTS.includes(text)) setText("");
            setError(null);
            field.current?.focus();
          }}
          className={AMOUNT}
        >
          Other
        </button>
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
        can fall, and it isn&apos;t offered to people in the US and some other countries. ybrand isn&apos;t
        affiliated with the company.{" "}
        <Link href="/about" className="whitespace-nowrap underline">
          How it works
        </Link>
      </p>
    </form>
  );
}
