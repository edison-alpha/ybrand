"use client";

import Link from "next/link";
import { CompanyLogo } from "@/components/brand/company-logo";
import { ScanReceipt } from "@/components/receipt/receipt";
import { Card } from "@/components/ui/card";
import { money } from "@/lib/format";
import { RECEIPTS, useLocalText } from "@/lib/hooks/use-local-flag";
import { dayOf, groupsOf, parseReceipts, type SavedReceipt } from "@/lib/receipts";

function statusOf(r: SavedReceipt): string {
  const done = r.buys.filter((b) => b.state === "done");
  if (r.practice) return "Practice run";
  if (!done.length) return "Not bought yet";
  const usd = done.reduce((sum, b) => sum + b.usd, 0);
  return `${money(usd)} in ${done.length} ${done.length === 1 ? "company" : "companies"}`;
}

/** The receipts on the shelf, newest first, each a strip of paper with its companies on it. */
export function ReceiptCards() {
  const all = parseReceipts(useLocalText(RECEIPTS)[0]);
  return (
    <section aria-labelledby="receipts" className="mt-12 lg:mt-16">
      <h2 id="receipts" className="px-1 text-[26px] font-extrabold tracking-[-0.03em] lg:px-0 lg:text-[36px]">
        Receipts
      </h2>
      {all.length ? (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
            {all.map((r) => {
              const owned = r.practice ? [] : r.buys.filter((b) => b.state === "done").map((b) => b.brand);
              const groups = groupsOf(r);
              return (
                <li key={r.id}>
                  <Link
                    href={`/receipt/${r.id}`}
                    className="paper flex h-full min-h-46 flex-col bg-s1 px-4 pt-5 pb-8 transition duration-300 active:scale-[.96] lg:hover:-translate-y-1"
                  >
                    <span className="line-clamp-2 text-[18px] leading-tight font-extrabold tracking-tight">
                      {r.store ?? "Receipt"}
                    </span>
                    <span className="mt-0.5 text-[14px] text-t2">{r.date && dayOf(r.date)}</span>
                    <span className="mt-auto flex h-10 items-center pt-4 [&>span+span]:-ml-2.5">
                      {groups.slice(0, 4).map((g) => (
                        <span
                          key={g.brand.id}
                          className={owned.includes(g.brand.id) ? "" : "opacity-60 grayscale"}
                        >
                          <CompanyLogo src={g.brand.image} name={g.brand.name} brand={g.brand.id} size={36} />
                        </span>
                      ))}
                    </span>
                    <span className="mt-3 text-[14px] font-semibold">{statusOf(r)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-6">
            <ScanReceipt />
          </div>
        </>
      ) : (
        <Card className="mt-4 px-5 py-8 text-center">
          <p className="mx-auto mb-5 max-w-100 text-t2">
            Photograph a shop receipt and own a piece of the companies on it.
          </p>
          <ScanReceipt />
        </Card>
      )}
    </section>
  );
}
