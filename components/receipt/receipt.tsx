"use client";

import { useQuery } from "@tanstack/react-query";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { HoldButton } from "@/components/buy/hold-button";
import { Icon } from "@/components/icons/icon";
import { editReceipt, useBasket } from "@/components/receipt/use-basket";
import { Page, PageTitle } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SkeletonLines } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { GoogleButton } from "@/components/wallet/google-button";
import { useSession } from "@/components/wallet/session-context";
import { api, messageOf } from "@/lib/api";
import { money } from "@/lib/format";
import { RECEIPT_AMOUNT, RECEIPTS, useLocalText, writeLocal } from "@/lib/hooks/use-local-flag";
import {
  biggest,
  DAY_LIMIT,
  dayOf,
  groupsOf,
  included,
  inCurrency,
  MIN_CENTS,
  parseReceipts,
  roundUp,
  spentToday,
  split,
  unsure,
  type Buy,
  type SavedReceipt,
} from "@/lib/receipts";
import { txUrl } from "@/lib/solana";

const ROUND = "round";
const AMOUNTS = ["1", "5", "20"];

/** One receipt: what was read, the basket made from it, and afterwards what was bought. */
export function ReceiptPage({ id }: { id: string }) {
  const [text] = useLocalText(RECEIPTS);
  // Lives here, because buying turns the basket into its result.
  const basket = useBasket(id);
  const all = parseReceipts(text);
  const r = all.find((x) => x.id === id);

  if (!r)
    return (
      <Page hero={<PageTitle>Receipt</PageTitle>}>
        <Card className="px-5 py-9 text-center">
          <h2 className="text-[20px] font-bold tracking-tight">This receipt isn&apos;t on this device</h2>
          <p className="mt-1 mb-5 text-t2">Receipts stay in the browser that scanned them.</p>
          <ScanReceipt />
        </Card>
      </Page>
    );

  const top = biggest(r);
  const facts = [r.date && dayOf(r.date), r.total && inCurrency(r.total, r.currency)].filter(Boolean);
  return (
    <Page hero={<PageTitle text={facts.join(", ")}>{r.store ?? "Your receipt"}</PageTitle>}>
      <MotionConfig reducedMotion="user">
        {top && (
          <p className="mb-5 max-w-160 px-1 text-[19px] leading-snug font-semibold text-balance lg:mb-7 lg:px-0 lg:text-[22px]">
            {Math.round(top.share * 100)}% of this went to {top.company}.
          </p>
        )}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-6">
          <div className="grid gap-4 lg:sticky lg:top-24 lg:order-2">
            {r.buys.length ? (
              <Result r={r} basket={basket} />
            ) : (
              <Basket r={r} basket={basket} spent={spentToday(all, new Date())} />
            )}
          </div>
          <Items r={r} />
        </div>
      </MotionConfig>
    </Page>
  );
}

export function ScanReceipt() {
  return (
    <Link
      href="/scan?mode=receipt"
      className="mx-auto flex h-13 max-w-80 items-center justify-center gap-2 rounded-full bg-ac text-[17px] font-semibold text-acink transition active:scale-[.97]"
    >
      <Icon name="scan" /> Scan a receipt
    </Link>
  );
}

function Items({ r }: { r: SavedReceipt }) {
  const router = useRouter();
  const locked = r.buys.length > 0;
  const [sure, setSure] = useState(false);
  const answer = (i: number, yes: boolean) =>
    editReceipt(r.id, (x) => ({ ...x, answers: { ...x.answers, [i]: yes } }));
  return (
    <Card aria-labelledby="items" className="lg:p-6">
      <h2 id="items" className="text-[20px] font-bold tracking-tight">
        What we read
      </h2>
      {!locked && (
        <p className="mt-0.5 text-[15px] text-t2">Untick what you don&apos;t want in the basket.</p>
      )}
      <ul className="mt-3 grid gap-1">
        {r.items.map((item, i) => {
          const owner = item.brand?.name ?? item.company;
          const doubt = !locked && unsure(r, i);
          return (
            <li
              key={i}
              className={`rounded-[20px] ${doubt ? "my-1 bg-[color-mix(in_srgb,#f5b301_20%,transparent)] p-3" : "py-1.5"}`}
            >
              <div className="flex items-center gap-3">
                <span className={item.brand ? "" : "opacity-50 grayscale"}>
                  <CompanyLogo
                    src={item.brand?.image ?? null}
                    name={owner ?? item.name}
                    brand={item.brand?.id}
                    size={44}
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.name}</span>
                  <span className="line-clamp-2 text-[14px] leading-snug text-t2">
                    {item.brand
                      ? owner
                      : owner
                        ? `${owner}, no shares available here`
                        : "No company behind it"}
                  </span>
                </span>
                <span className="text-right text-[15px] tabular-nums">
                  {item.price != null && inCurrency(item.price, r.currency)}
                </span>
                {item.brand && !doubt ? (
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={included(r, i)}
                    aria-label={`${item.name} in the basket`}
                    disabled={locked}
                    onClick={() => answer(i, !included(r, i))}
                    className="group -mr-2 grid size-11 place-items-center rounded-full transition active:scale-90 disabled:opacity-45"
                  >
                    <span className="grid size-7 place-items-center rounded-full border-2 border-t3 text-transparent transition group-aria-checked:border-ac group-aria-checked:bg-ac group-aria-checked:text-acink">
                      <Icon name="tick" size={18} />
                    </span>
                  </button>
                ) : (
                  <span className="-mr-2 w-11" />
                )}
              </div>
              {doubt && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <p className="min-w-40 flex-1 text-[15px]">
                    Not sure{item.raw ? ` about “${item.raw}”` : ""}. Is it from {owner}?
                  </p>
                  <Button className="rounded-full" onClick={() => answer(i, true)}>
                    Yes
                  </Button>
                  <Button className="rounded-full" onClick={() => answer(i, false)}>
                    No
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onBlur={() => setSure(false)}
        onClick={() => {
          if (!sure) return setSure(true);
          writeLocal(RECEIPTS, (text) => JSON.stringify(parseReceipts(text).filter((x) => x.id !== r.id)));
          router.push("/shelf");
        }}
        className="mt-3 h-11 rounded-full px-1 text-[15px] font-semibold text-neg"
      >
        {sure ? "Tap again to delete it" : "Delete this receipt"}
      </button>
    </Card>
  );
}

type Buying = ReturnType<typeof useBasket>;

function Basket({ r, basket, spent }: { r: SavedReceipt; basket: Buying; spent: number }) {
  const session = useSession();
  const [error, setError] = useState<string | null>(null);
  const [saved, setAmount] = useLocalText(RECEIPT_AMOUNT);
  const change = roundUp(r);
  const choices = [...(change == null ? [] : [ROUND]), ...AMOUNTS];
  const choice = choices.includes(saved) ? saved : "5";
  // Without a key for the fee wallet nothing can be bought yet; the same screens then work with pretend money.
  const health = useQuery({ queryKey: ["health"], queryFn: api.health, staleTime: 300_000 });
  const practice = health.data?.trading === false;
  const wallet = session.address;
  const cash = useQuery({
    queryKey: ["holdings", wallet],
    queryFn: () => api.holdings(wallet!),
    enabled: !!wallet && !practice,
  }).data?.usdc;

  const groups = groupsOf(r);
  const cents = choice === ROUND ? Math.max(change!, MIN_CENTS) : Number(choice) * 100;
  const { lines, left } = split(groups, cents);
  const usd = cents / 100;
  const doubts = r.items.filter((_, i) => unsure(r, i)).length;
  const overLimit = !practice && spent + usd > DAY_LIMIT;

  if (!groups.length)
    return (
      <Card className="p-6">
        <h2 className="text-[20px] font-bold tracking-tight">Nothing to own here yet</h2>
        <p className="mt-1 text-t2">
          {doubts
            ? "Tell us below if we read the marked lines right."
            : "The companies behind this receipt have no shares available here."}
        </p>
      </Card>
    );

  const buy = () =>
    basket.start(
      lines.map((l): Buy => ({
        brand: l.group.brand.id,
        name: l.group.brand.name,
        image: l.group.brand.image,
        usd: l.cents / 100,
        state: "waiting",
        signature: null,
        error: null,
      })),
      practice,
    );

  return (
    <Card aria-labelledby="basket" className="bg-s1 p-5 lg:p-6">
      <h2 id="basket" className="text-[20px] font-bold tracking-tight">
        Own what you bought
      </h2>
      <div role="radiogroup" aria-label="How much" className="mt-3 flex gap-1.5">
        {choices.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={c === choice}
            onClick={() => setAmount(c)}
            className={`h-12 rounded-full bg-s2 text-[15px] font-semibold transition active:scale-95 aria-checked:bg-ac aria-checked:text-acink ${c === ROUND ? "flex-2" : "flex-1"}`}
          >
            {c === ROUND ? "Round up" : `$${c}`}
          </button>
        ))}
      </div>
      {choice === ROUND && (
        <p className="mt-2.5 text-[15px] text-t2">
          Your change is {money(change! / 100)}.
          {change! < MIN_CENTS && " The smallest buy is $1, so we make it $1."}
        </p>
      )}

      <ul className="mt-4 grid gap-1">
        {lines.map((l) => (
          <Line key={l.group.brand.id} group={l.group} usd={l.cents / 100} />
        ))}
      </ul>
      {left.length > 0 && (
        <p className="mt-2 text-[15px] text-t2">
          {left.map((g) => g.brand.name).join(", ")} would get less than $1, so that part goes to{" "}
          {lines[0]!.group.brand.name}. Pick a larger amount to own {left.length > 1 ? "them" : "it"} too.
        </p>
      )}
      {doubts > 0 && (
        <p className="mt-2 text-[15px] font-semibold">
          {doubts === 1 ? "One line needs" : `${doubts} lines need`} your answer first to count.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 text-center text-neg">
          {error}
        </p>
      )}
      <div className="mt-5">
        {health.isPending ? (
          <SkeletonLines />
        ) : overLimit ? (
          <p className="rounded-[20px] bg-s2 p-4 text-center text-[15px]">
            Receipts can spend up to ${DAY_LIMIT} a day, and {money(spent)} is used. Pick less, or come back
            tomorrow.
          </p>
        ) : practice ? (
          <HoldButton label={`Hold to try ${money(usd)}`} onDone={buy} />
        ) : !wallet ? (
          <GoogleButton label="Sign in with Google to buy" onError={setError} />
        ) : cash != null && cash < usd ? (
          <Link
            href="/yours"
            className="grid h-13 w-full place-items-center rounded-full bg-ac text-base font-semibold text-acink"
          >
            Add USDC first
          </Link>
        ) : (
          <HoldButton label={`Hold to buy ${money(usd)}`} onDone={buy} />
        )}
      </div>
      <p className="mt-1 text-center text-[13px] leading-relaxed text-t2">
        {practice ? (
          "Buying isn't switched on yet. This is a practice run with pretend money."
        ) : (
          <>
            Tokens that follow the share price, without voting rights. Prices can fall. Not offered in the US
            and some other countries.{" "}
            <Link href="/about" className="whitespace-nowrap underline">
              How it works
            </Link>
          </>
        )}
      </p>
    </Card>
  );
}

/** A company in the basket. Tapping it explains the company. */
function Line({ group, usd }: { group: ReturnType<typeof groupsOf>[number]; usd: number }) {
  const [open, setOpen] = useState(false);
  const { brand, items } = group;
  const about = useQuery({
    queryKey: ["about", brand.id],
    queryFn: () => api.about(brand.id),
    enabled: open,
    staleTime: Infinity,
  });
  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 rounded-[20px] py-1.5 text-left transition active:scale-[.98]"
      >
        <CompanyLogo src={brand.image} name={brand.name} brand={brand.id} size={48} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{brand.name}</span>
          <span className="block truncate text-[14px] text-t2">{items.join(", ")}</span>
        </span>
        <span className="text-[17px] font-bold tabular-nums">{money(usd)}</span>
        <Icon
          name="chev-down"
          size={18}
          className={`text-t2 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-1 mb-2 rounded-[20px] bg-s2 p-4 text-[15px] leading-relaxed"
        >
          {about.isPending ? (
            <SkeletonLines />
          ) : (
            <p>{about.isError ? messageOf(about.error) : (about.data.text ?? "We don't know enough yet.")}</p>
          )}
          <p className="mt-2 flex justify-between gap-3 text-[13px] text-t2">
            {about.data?.text ? "Written by AI. Not advice." : ""}
            <Link href={`/brand/${brand.id}`} className="underline">
              Price and chart
            </Link>
          </p>
        </motion.div>
      )}
    </li>
  );
}

const STATE = {
  waiting: "Not bought",
  failed: "Not bought",
  unknown: "Check your wallet",
  done: "Bought",
} as const;

function Result({ r, basket }: { r: SavedReceipt; basket: Buying }) {
  const busy = basket.now != null;
  const count = (...states: Buy["state"][]) => r.buys.filter((b) => states.includes(b.state)).length;
  const done = count("done");
  const open = count("failed", "waiting");
  const lost = count("unknown");
  const title = busy
    ? "Buying your basket"
    : r.practice
      ? "Practice done"
      : done === 0
        ? lost
          ? "We lost track of this one"
          : "Nothing was bought"
        : `You now own a piece of ${done} ${done === 1 ? "company" : "companies"}`;
  return (
    <Card aria-labelledby="basket" className="bg-s1 p-5 lg:p-6">
      <h2 id="basket" role="status" className="text-[24px] leading-tight font-extrabold tracking-[-0.03em]">
        {title}
      </h2>
      {r.practice && !busy && (
        <p className="mt-1 text-t2">Nothing was bought and no money moved. This is how it will look.</p>
      )}
      <ul className="mt-4 grid gap-1">
        {r.buys.map((b) => (
          <li key={b.brand} className="flex items-center gap-3 py-1.5">
            <motion.span
              initial={false}
              animate={b.state === "done" ? { scale: [1, 1.18, 1] } : { scale: 1 }}
              className={`transition duration-500 ${b.state === "done" ? "" : "opacity-60 grayscale"}`}
            >
              <CompanyLogo src={b.image} name={b.name} brand={b.brand} size={48} />
            </motion.span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{b.name}</span>
              <span className={`block text-[14px] ${b.state === "failed" ? "text-neg" : "text-t2"}`}>
                {busy && b.state !== "done" && b.state !== "failed"
                  ? "On its way"
                  : r.practice && b.state === "done"
                    ? "Practice"
                    : STATE[b.state]}
                {b.state === "failed" && b.error && `. ${b.error}`}
              </span>
            </span>
            {b.signature && (
              <a
                href={txUrl(b.signature)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[14px] text-t2 underline"
              >
                Proof
              </a>
            )}
            <span className="text-[17px] font-bold tabular-nums">{money(b.usd)}</span>
            <span className="grid w-6 place-items-center">
              {b.state === "done" ? (
                <Icon name="tick" size={20} className="text-pos" />
              ) : (
                busy && b.state !== "failed" && <Spinner />
              )}
            </span>
          </li>
        ))}
      </ul>
      {!busy && (
        <div className="mt-5 grid gap-2.5">
          {open > 0 && (
            <Button variant="primary" wide className="rounded-full" onClick={() => basket.again(r)}>
              Try the rest again
            </Button>
          )}
          {(r.practice || (!done && !lost)) && (
            <Button
              wide
              className="rounded-full"
              onClick={() => editReceipt(r.id, (x) => ({ ...x, buys: [], boughtAt: null, practice: false }))}
            >
              Back to the basket
            </Button>
          )}
          <Link
            href="/shelf"
            className="grid h-13 place-items-center rounded-full bg-s2 text-base font-semibold transition active:scale-[.98]"
          >
            See my shelf
          </Link>
        </div>
      )}
    </Card>
  );
}
