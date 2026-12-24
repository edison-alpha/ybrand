"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useDeferredValue, useRef, useState, type ReactNode } from "react";
import { CoinGeckoCredit } from "@/components/brand/coingecko";
import { CompanyLogo } from "@/components/brand/company-logo";
import { ShelfStrip } from "@/components/shelf/shelf";
import { Icon } from "@/components/icons/icon";
import { ViewIcon } from "@/components/icons/view-icon";
import { Card } from "@/components/ui/card";
import { SkeletonRow } from "@/components/ui/skeleton";
import { api, messageOf } from "@/lib/api";
import { brandSurface } from "@/lib/brand-colors";
import { pct, price } from "@/lib/format";
import { PICKS, useLocalFlag, useLocalText } from "@/lib/hooks/use-local-flag";

export type Row = {
  id: string;
  name: string;
  makes: string;
  color: string | null;
  symbol: string;
  image: string | null;
  price: number | null;
  change: number | null;
};

/**
 * Search over product names and companies, then the brands as cards or a list. Others come from CoinGecko's list.
 * `children` is the page's heading: on a computer it shares a row with the shelf.
 */
export function BrandList({ rows: listed, children }: { rows: Row[]; children: ReactNode }) {
  const field = useRef<HTMLInputElement>(null);
  const picks = useLocalText(PICKS)[0].split(",");
  const rows = [
    ...listed.filter((r) => picks.includes(r.id)),
    ...listed.filter((r) => !picks.includes(r.id)),
  ];
  const [text, setText] = useState("");
  const [asList, setAsList] = useLocalFlag("brands-list");
  const q = useDeferredValue(text.trim().toLowerCase());
  const shown = q ? rows.filter((r) => `${r.name} ${r.makes} ${r.symbol}`.toLowerCase().includes(q)) : rows;
  const more = useQuery({
    queryKey: ["search", q],
    queryFn: () => api.search(q),
    enabled: q.length > 1,
    staleTime: 600_000,
  });
  const others: Row[] = (q.length > 1 ? (more.data ?? []) : [])
    .filter((m) => !rows.some((r) => r.id === m.id))
    .map((m) => ({
      ...m,
      makes: m.symbol.toUpperCase(),
      color: null,
      image: null,
      price: null,
      change: null,
    }));
  const all = [...shown, ...others];
  const searching = q.length > 1 && more.isPending;

  return (
    // The search field sticks on a phone, so it has to be a direct child of the long block.
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-x-12">
      <div className="lg:self-end">{children}</div>
      <div className="sticky top-[max(10px,env(safe-area-inset-top))] z-20 mt-4 flex gap-2.5 lg:static lg:mt-7">
        <label className="glass-clear flex h-13 flex-1 items-center gap-2.5 rounded-full pr-1 pl-4.5 lg:h-15 focus-within:outline-2 focus-within:outline-t1">
          <Icon name="search" />
          <span className="sr-only">Search a product or company</span>
          <input
            ref={field}
            type="search"
            enterKeyHint="search"
            // Results come while typing, so the search key only has to put the keyboard away.
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="iPhone, Sprite, Nike"
            autoComplete="off"
            className="h-full flex-1 bg-transparent text-[17px] outline-none placeholder:text-t3 [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                setText("");
                field.current?.focus();
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full text-t2 transition active:scale-90"
            >
              <Icon name="close" />
            </button>
          )}
        </label>
        <Link
          href="/scan"
          className="flex h-13 items-center gap-2 rounded-full bg-ac px-5 text-[17px] font-semibold text-acink transition active:scale-[.97] lg:hidden"
        >
          <Icon name="scan" /> Scan
        </Link>
      </div>

      {/* On a phone the results need the room; on a computer the shelf sits beside the search and stays. */}
      <div
        className={`lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center ${q ? "max-lg:hidden" : ""}`}
      >
        <ShelfStrip />
      </div>

      <div className="mt-6 mb-2.5 flex items-center justify-between px-1 lg:col-span-2 lg:mt-12 lg:mb-4 lg:px-0">
        <h2 className="text-[20px] lg:text-[26px] font-bold tracking-tight">Brands</h2>
        <div role="radiogroup" aria-label="Show brands as" className="glass-flat flex rounded-full p-1">
          {(["cards", "list"] as const).map((kind) => (
            <button
              key={kind}
              type="button"
              role="radio"
              aria-checked={asList === (kind === "list")}
              aria-label={kind === "cards" ? "Cards" : "List"}
              onClick={() => setAsList(kind === "list")}
              className="grid size-11 place-items-center rounded-full text-t2 transition active:scale-95 aria-checked:bg-s2 aria-checked:text-t1"
            >
              <ViewIcon kind={kind} />
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        {all.length > 0 &&
          (asList ? (
            <Card flush>
              <ul className="lg:grid lg:grid-cols-2 lg:gap-x-4">
                {all.map((r) => (
                  <li key={r.id}>
                    <CompanyRow r={r} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
              {all.map((r, i) => (
                <li key={r.id} className="pop-in" style={{ animationDelay: `${Math.min(i, 10) * 35}ms` }}>
                  <CompanyCard r={r} />
                </li>
              ))}
            </ul>
          ))}
        {searching && <SkeletonRow />}
        {!searching && !all.length && (
          <Card className="text-center text-t2">
            {more.isError
              ? messageOf(more.error)
              : `No listed company found for “${text.trim()}”. Try the company's name, or scan the product.`}
          </Card>
        )}
        <p className="mt-4 px-3 text-[13px] text-t2">
          <CoinGeckoCredit lead="Prices from" />
        </p>
      </div>
    </div>
  );
}

function Change({ value }: { value: number | null }) {
  if (value == null) return null;
  return (
    <span className={`block text-[13px] tabular-nums ${value < 0 ? "text-neg" : "text-pos"}`}>
      {pct(value, 1)} today
    </span>
  );
}

/** A card in the company's own colour, which its logo melts into. */
function CompanyCard({ r }: { r: Row }) {
  return (
    <Link
      href={`/brand/${r.id}`}
      style={brandSurface(r.color)}
      className={`flex h-full min-h-46 flex-col rounded-[28px] p-4 transition active:scale-[.96] sm:min-h-54 lg:min-h-60 lg:p-5 lg:hover:-translate-y-1 ${r.color ? "brand-rim" : "glass-flat"}`}
    >
      <CompanyLogo src={r.image} name={r.name} size={68} />
      <span className="mt-auto line-clamp-2 pt-4 text-[20px] leading-tight font-bold tracking-tight">
        {r.name}
      </span>
      <span className="mt-0.5 line-clamp-1 text-[14px]">{r.makes}</span>
      {r.price != null && (
        <span className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-2 font-semibold tabular-nums">
          <span className="text-[17px]">{price(r.price)}</span>
          {r.change != null && (
            <span className={`text-[14px] ${r.change < 0 ? "text-neg" : "text-pos"}`}>
              {pct(r.change, 1)}
              <span className="sr-only"> today</span>
            </span>
          )}
        </span>
      )}
    </Link>
  );
}

function CompanyRow({ r }: { r: Row }) {
  return (
    <Link
      href={`/brand/${r.id}`}
      className="flex items-center gap-3.5 rounded-[20px] px-3 py-2.5 transition hover:bg-hov active:bg-s2"
    >
      <CompanyLogo src={r.image} name={r.name} />
      <span className="flex-1">
        <span className="block truncate text-[17px] font-semibold">{r.name}</span>
        <span className="block truncate text-[14px] text-t2">{r.makes}</span>
      </span>
      {r.price != null && (
        <span className="shrink-0 text-right">
          <span className="block font-semibold tabular-nums">{price(r.price)}</span>
          <Change value={r.change} />
        </span>
      )}
    </Link>
  );
}
