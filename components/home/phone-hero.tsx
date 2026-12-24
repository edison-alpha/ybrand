"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { useLogos } from "@/components/brand/use-logos";
import { HomeArt } from "@/components/home/home-art";
import { SearchButton } from "@/components/home/search-button";
import { SettingsLink } from "@/components/settings/avatar";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/components/wallet/session-context";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import { useLocalFlag } from "@/lib/hooks/use-local-flag";

/** Top of the home screen on a phone: the promise for someone new, and what they own for someone who has bought. */
export function PhoneHero() {
  const { ready, address } = useSession();
  const { data } = useQuery({
    queryKey: ["holdings", address],
    queryFn: () => api.holdings(address!),
    enabled: !!address,
  });
  const logos = useLogos();
  // Remembered on the device, so an owner doesn't see the newcomer's version while the account loads.
  const [owned, setOwned] = useLocalFlag("owns");
  const stocks = data?.stocks ?? [];
  const known = data ? stocks.length > 0 : ready && !address ? false : null;
  useEffect(() => {
    if (known != null && known !== owned) setOwned(known);
  }, [known, owned, setOwned]);

  if (!(known ?? owned))
    return (
      <div className="lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[clamp(28px,calc(13vw-13px),38px)] leading-[1.02] font-extrabold tracking-[-0.045em] text-balance">
            Be more than a customer
          </h1>
          <span className="flex shrink-0 gap-2.5">
            <SearchButton />
            <SettingsLink />
          </span>
        </div>
        <div className="relative mt-3 min-h-22">
          <p className="max-w-[min(38vw,152px)] text-[16px] leading-snug font-medium">
            Pick a brand you love and own a piece from $1.
          </p>
          <HomeArt />
        </div>
      </div>
    );

  const total = money(stocks.reduce((n, s) => n + (s.usd ?? 0), 0));
  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[20px] font-bold tracking-tight">Your brands</h1>
        <span className="flex shrink-0 gap-2.5">
          <SearchButton />
          <SettingsLink />
        </span>
      </div>
      <Link href="/yours" className="mt-1 block text-[60px] leading-none font-extrabold tracking-[-0.045em]">
        {data ? (
          <>
            <span className="sr-only">Worth {total}. Open your wallet</span>
            <RollingNumber value={total} />
          </>
        ) : (
          <Skeleton className="h-18 w-44" />
        )}
      </Link>
      <div className="mt-4 flex h-11 -space-x-2.5">
        {stocks.slice(0, 4).map((s) => (
          <CompanyLogo
            key={s.mint}
            src={(s.brand && logos[s.brand]) || s.icon}
            name={s.name}
            brand={s.brand}
            size={44}
          />
        ))}
      </div>
    </div>
  );
}
