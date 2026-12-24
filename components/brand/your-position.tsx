"use client";

import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { useSession } from "@/components/wallet/session-context";
import { api } from "@/lib/api";
import { compactAmount, money } from "@/lib/format";
import { cx } from "@/utils/cx";

/** What the signed-in person owns of this company. Shows nothing until they own some. */
export function YourPosition({ brand, className }: { brand: string; className?: string }) {
  const { address } = useSession();
  const { data } = useQuery({
    queryKey: ["holdings", address],
    queryFn: () => api.holdings(address!),
    enabled: !!address,
  });
  const mine = data?.stocks.filter((s) => s.brand === brand) ?? [];
  if (!mine.length) return null;
  const shares = mine.reduce((n, s) => n + s.shares, 0);
  const usd = mine.reduce((n, s) => n + (s.usd ?? 0), 0);
  return (
    <Card className={cx("flex items-center justify-between gap-4", className)}>
      <div>
        <h2 className="text-[15px] text-t2">You own</h2>
        <p className="text-[28px] leading-tight font-bold tracking-tight tabular-nums">{money(usd)}</p>
      </div>
      <p className="text-right text-t2 tabular-nums">
        {compactAmount(shares)} {shares === 1 ? "share" : "shares"}
      </p>
    </Card>
  );
}
