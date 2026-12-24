"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useDeferredValue, useEffect, useRef } from "react";
import { CoinGeckoCredit } from "@/components/brand/coingecko";
import { CompanyLogo } from "@/components/brand/company-logo";
import { useStockLogos } from "@/components/brand/use-logos";
import { ShelfStrip } from "@/components/shelf/shelf";
import { Icon } from "@/components/icons/icon";
import { ViewIcon } from "@/components/icons/view-icon";
import { Card } from "@/components/ui/card";
import { SkeletonRow } from "@/components/ui/skeleton";
import { api, messageOf } from "@/lib/api";
import { brandSurface } from "@/lib/brand-colors";
import { pct, price } from "@/lib/format";
import { PICKS, useLocalFlag, useLocalText } from "@/lib/hooks/use-local-flag";
import { setSearch, useSearch } from "@/lib/search";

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

/** Search over product names and companies, then the brands as cards or a list. Others come from CoinGecko's list. */
export function BrandList({ rows: listed }: { rows: Row[] }) {
  const field = useRef<HTMLInputElement>(null);
  const picks = useLocalText(PICKS)[0].split(",");
  const rows = [
    ...listed.filter((r) => picks.includes(r.id)),
    ...listed.filter((r) => !picks.includes(r.id)),
  ];
  const { text, open } = useSearch();
  const top = useRef<HTMLDivElement>(null);
  // On a phone the field is at the bottom, so the results take the whole screen above it.
  // Closing the search goes back to where the page was.
  const from = useRef<number | null>(null);
  useEffect(() => {
    if (open) {
      from.current = window.scrollY;
      top.current?.scrollIntoView();
    } else if (from.current != null) {
      window.scrollTo(0, from.current);
      from.current = null;
    }
  }, [open]);
  const [asList, setAsList] = useLocalFlag("brands-list");
  const q = useDeferredValue(text.trim().toLowerCase());
  const shown = q ? rows.filter((r) => `${r.name} ${r.makes} ${r.symbol}`.toLowerCase().includes(q)) : rows;
  const more = useQuery({
    queryKey: ["search", q],
    queryFn: () => api.search(q),
    enabled: q.length > 1,
    staleTime: 600_000,
  });
  const found = (q.length > 1 ? (more.data ?? []) : []).filter((m) => !rows.some((r) => r.id === m.id));
  const logos = useStockLogos(q.length > 1);
  // A stock listed after the logos were saved: its own page knows the picture.
  const asked = useQueries({
    queries: (logos ? found.filter((m) => !logos[m.id]) : []).map((m) => ({
      queryKey: ["logo", m.id],
      queryFn: async () => {
        const { image } = await api.brand(m.id);
        // Some issuers put their own logo there, which would look like the company's.
        return { id: m.id, image: image && /dinari-logo|missing_/.test(image) ? null : image };
      },
      staleTime: Infinity,
      retry: false,
    })),
  });
  const others = found.map((m): Row => ({
    ...m,
    makes: m.symbol.toUpperCase(),
    color: null,
    image: logos?.[m.id] ?? asked.find((a) => a.data?.id === m.id)?.data?.image ?? null,
    price: null,
    change: null,
  }));
  const all = [...shown, ...others];
  const searching = q.length > 1 && more.isPending;

  return (
    <div ref={top} className={open ? "min-h-dvh scroll-mt-4" : undefined}>
      <div className="sticky top-20 z-20 flex max-lg:hidden">
        <label className="glass-clear flex h-15 flex-1 items-center gap-2.5 rounded-full pr-1 pl-4.5 focus-within:outline-2 focus-within:outline-t1">
          <Icon name="search" />
          <span className="sr-only">Search a product or company</span>
          <input
            ref={field}
            type="search"
            enterKeyHint="search"
            // Results come while typing, so the search key only has to put the keyboard away.
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            value={text}
            onChange={(e) => setSearch({ text: e.target.value })}
            placeholder="iPhone, Sprite, Nike"
            autoComplete="off"
            className="h-full flex-1 bg-transparent text-[17px] outline-none placeholder:text-t3 [&::-webkit-search-cancel-button]:hidden"
          />
          {text && (
            <button
              type="button"
              aria-label="Clear the search"
              onClick={() => {
                setSearch({ text: "" });
                field.current?.focus();
              }}
              className="grid size-11 shrink-0 place-items-center rounded-full text-t2 transition active:scale-90"
            >
              <Icon name="close" />
            </button>
          )}
        </label>
      </div>

      {!q && !open && <ShelfStrip />}
      {!q && !open && (
        <Link
          href="/scan?mode=receipt"
          className="glass-flat mt-3 flex items-center gap-3 rounded-[28px] p-4.5 transition active:scale-[.98]"
        >
          <span className="flex-1">
            <span className="block text-[19px] leading-tight font-extrabold tracking-tight">
              Turn a receipt into shares
            </span>
            <span className="mt-0.5 block text-[15px] text-t2">
              Shop as usual, then own a piece of what you bought.
            </span>
          </span>
          <Icon name="chev-right" size={18} />
        </Link>
      )}

      <div className="mt-6 mb-2.5 flex items-center justify-between px-1 lg:mt-10 lg:mb-4 lg:px-0">
        <h2 className="text-[26px] font-extrabold tracking-[-0.03em] lg:text-[36px]">Brands</h2>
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

      <div>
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
      className={`group flex h-full min-h-54 flex-col rounded-[32px] p-4 transition duration-300 active:scale-[.95] lg:min-h-64 lg:p-5 lg:hover:-translate-y-1.5 ${r.color ? "puff" : "glass-flat"}`}
    >
      <span className="flex items-start justify-between">
        <span className="-mt-1 -ml-1 block transition duration-300 group-hover:scale-108 group-hover:-rotate-6">
          <CompanyLogo src={r.image} name={r.name} brand={r.id} size={92} />
        </span>
        {r.change != null && (
          <span className="rounded-full bg-s2 px-2.5 py-1 text-[13px] font-semibold tabular-nums">
            {pct(r.change, 1)}
            <span className="sr-only"> today</span>
          </span>
        )}
      </span>
      <span
        // A very long word, such as Optoelectronics, would be cut off at the card's edge.
        className={`mt-auto line-clamp-2 pt-3 leading-[1.05] font-extrabold tracking-[-0.035em] ${/\S{13}/.test(r.name) ? "text-[17px] lg:text-[21px]" : "text-[22px] lg:text-[25px]"}`}
      >
        {r.name}
      </span>
      <span className="mt-1 line-clamp-1 text-[14px] font-medium">{r.makes}</span>
      {r.price != null && (
        <span className="mt-2 text-[19px] font-bold tracking-tight tabular-nums">{price(r.price)}</span>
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
      <CompanyLogo src={r.image} name={r.name} brand={r.id} size={52} />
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
