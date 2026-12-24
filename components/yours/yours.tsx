"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Holding, Holdings } from "@ybrand/sdk";
import { CompanyLogo, USDC_LOGO } from "@/components/brand/company-logo";
import { ActionIcon } from "@/components/icons/action-icon";
import { useLogos } from "@/components/brand/use-logos";
import { SettingsLink } from "@/components/settings/avatar";
import { useToast } from "@/components/shell/toast-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TitledModal } from "@/components/ui/modal";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Skeleton, SkeletonRow } from "@/components/ui/skeleton";
import { useSession } from "@/components/wallet/session-context";
import { Send, Swap } from "@/components/yours/move-money";
import { inCatalog } from "@/lib/catalog";
import { api, messageOf } from "@/lib/api";
import { compactAmount, money } from "@/lib/format";
import { QR_SIZE, qrMatrix } from "@/lib/qr";

const ACTIONS = [
  { key: "add", label: "Add" },
  { key: "send", label: "Send" },
  { key: "swap", label: "Swap" },
] as const;

export function Yours() {
  const { ready, address } = useSession();
  const router = useRouter();
  const signedOut = ready && !address;
  useEffect(() => {
    if (signedOut) router.replace("/welcome?next=/yours");
  }, [signedOut, router]);

  return (
    <>
      <div className="flex items-end justify-between gap-3 px-1 lg:px-0">
        <h1 className="text-[30px] leading-tight font-bold tracking-tight lg:text-[40px]">Wallet</h1>
        <span className="shrink-0 lg:hidden">
          <SettingsLink />
        </span>
      </div>
      {address ? (
        <Portfolio address={address} />
      ) : (
        <Card className="mt-5" role="status" aria-label="Loading your account">
          <Skeleton className="h-10 w-40" />
          <SkeletonRow className="mt-4" />
        </Card>
      )}
    </>
  );
}

function Portfolio({ address }: { address: string }) {
  const [sheet, setSheet] = useState<"add" | "send" | "swap" | null>(null);
  const { data, error, refetch } = useQuery({
    queryKey: ["holdings", address],
    queryFn: () => api.holdings(address!),
    refetchInterval: 30_000,
  });
  const logos = useLogos();
  const stocks = (data?.stocks ?? []).map((s) => ({ ...s, icon: (s.brand && logos[s.brand]) || s.icon }));
  const total = money(stocks.reduce((n, s) => n + (s.usd ?? 0), data?.usdc ?? 0));
  const close = () => setSheet(null);

  return (
    <div className="lg:mt-7 lg:grid lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div className="glass rounded-[28px] max-lg:bg-transparent max-lg:shadow-none max-lg:backdrop-filter-none lg:sticky lg:top-23 lg:p-6">
        <div className="mt-8 grid min-h-17 place-items-center lg:mt-4">
          {data ? (
            <p className="text-[56px] leading-none font-bold tracking-tight">
              <span className="sr-only">Everything you have is worth {total}</span>
              <RollingNumber value={total} />
            </p>
          ) : error ? (
            <div role="alert" className="flex items-center gap-3">
              {messageOf(error)}
              <Button className="rounded-full" onClick={() => void refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            <Skeleton className="h-14 w-44" />
          )}
        </div>

        <div className="mt-7 grid grid-cols-3 gap-2">
          {ACTIONS.map((a) => (
            <button
              key={a.key}
              type="button"
              disabled={a.key !== "add" && !data}
              onClick={() => setSheet(a.key)}
              className="glass-flat flex h-21 flex-col items-center justify-center gap-1.5 rounded-[22px] text-[16px] font-semibold transition active:scale-95 lg:bg-s2 lg:shadow-none lg:hover:bg-hov disabled:opacity-45"
            >
              <span className="grid text-t2">
                <ActionIcon kind={a.key} />
              </span>
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-3.5 lg:mt-0">
        {!data && !error && (
          <Card flush role="status" aria-label="Loading what you own">
            <SkeletonRow />
            <SkeletonRow />
          </Card>
        )}
        {data && data.usdc > 0 && (
          <Card flush>
            <div className="flex items-center gap-3.5 px-3 py-2.5">
              <CompanyLogo src={USDC_LOGO} name="USDC" />
              <span className="flex-1">
                <span className="block text-[17px] font-semibold">USDC</span>
                <span className="block text-[14px] text-t2">Ready to spend</span>
              </span>
              <span className="font-semibold tabular-nums">{money(data.usdc)}</span>
            </div>
          </Card>
        )}

        {data && (
          <Card flush>
            {stocks.length ? (
              <ul>
                {stocks.map((s) => (
                  <li key={s.mint}>
                    <HoldingRow s={s} />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-8 text-center lg:py-20">
                <p className="text-[17px] font-semibold">You don&apos;t own anything yet</p>
                <p className="mt-1 mb-4 text-t2">Scan something you bought this week and start with $1.</p>
                <Link
                  href="/scan"
                  className="inline-grid h-11 place-items-center rounded-full bg-ac px-6 font-semibold text-acink"
                >
                  Scan a product
                </Link>
              </div>
            )}
          </Card>
        )}
      </div>
      {sheet === "add" && <AddUsdc address={address} onClose={close} />}
      {sheet === "send" && data && <Send data={data} onClose={close} onAdd={() => setSheet("add")} />}
      {sheet === "swap" && data && <Swap data={data} onClose={close} onAdd={() => setSheet("add")} />}
    </div>
  );
}

function HoldingRow({ s }: { s: Holding }) {
  const name = (s.brand && inCatalog(s.brand)?.name) || s.name;
  const body = (
    <>
      <CompanyLogo src={s.icon} name={name} />
      <span className="flex-1">
        <span className="block truncate text-[17px] font-semibold">{name}</span>
        <span className="block text-[14px] text-t2 tabular-nums">
          {compactAmount(s.shares)} {s.shares === 1 ? "share" : "shares"}
        </span>
      </span>
      <span className="font-semibold tabular-nums">{s.usd == null ? "No price" : money(s.usd)}</span>
    </>
  );
  const cls = "flex items-center gap-3.5 rounded-[20px] px-3 py-2.5";
  return s.brand ? (
    <Link href={`/brand/${s.brand}`} className={`${cls} transition hover:bg-hov`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function AddUsdc({ address, onClose }: { address: string; onClose: () => void }) {
  const toast = useToast();
  const qr = qrMatrix(address);
  return (
    <TitledModal title="Add USDC" onClose={onClose}>
      <p className="text-t2">
        Send USDC on the <b className="text-t1">Solana</b> network to your address. USDC sent on another
        network is lost.
      </p>
      {qr && (
        <svg
          viewBox={`-3 -3 ${QR_SIZE + 6} ${QR_SIZE + 6}`}
          className="mx-auto my-5 size-52 rounded-3xl bg-white"
          role="img"
          aria-label="QR code of your address"
          shapeRendering="crispEdges"
        >
          <path
            fill="#000"
            d={qr.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ""))).join("")}
          />
        </svg>
      )}
      <p className="text-center font-mono text-[13px] break-all">{address}</p>
      <Button
        variant="primary"
        wide
        className="mt-5 rounded-full"
        onClick={() =>
          navigator.clipboard.writeText(address).then(
            () => toast.show("Address copied"),
            () => toast.show("Copying didn't work. Select the address instead.", { error: true }),
          )
        }
      >
        Copy address
      </Button>
    </TitledModal>
  );
}
