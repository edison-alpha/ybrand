import { ApiError, type Brand, type Point, type Token } from "@ybrand/sdk";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense, type CSSProperties } from "react";
import { BuyBar, BuyPanel } from "@/components/buy/buy-bar";
import { CoinGeckoCredit } from "@/components/brand/coingecko";
import { CompanyLogo } from "@/components/brand/company-logo";
import { LivePrice, PriceChart, PriceRoom } from "@/components/brand/price-hero";
import { YourPosition } from "@/components/brand/your-position";
import { BackLink } from "@/components/shell/back-link";
import { Hills, Sheet, WIDTH } from "@/components/shell/page";
import { Card } from "@/components/ui/card";
import { DetailRow } from "@/components/ui/detail-row";
import { Retry } from "@/components/ui/retry";
import { Skeleton, SkeletonLines } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { brandSurface } from "@/lib/brand-colors";
import { inCatalog } from "@/lib/catalog";
import { compactMoney, nf, price, shortAddress } from "@/lib/format";
import { addressUrl } from "@/lib/solana";

type Props = { params: Promise<{ id: string }> };

/** Asked once per visit: the title and the page both need it. */
const brand = cache((id: string) =>
  api.brand(id).catch((e: unknown) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }),
);

async function load(params: Props["params"]): Promise<Brand> {
  return (await brand((await params).id)) ?? notFound();
}

const nameOf = (r: Brand) => inCatalog(r.id)?.name ?? r.name;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = nameOf(await load(params));
  return {
    title: name,
    description: `Own a piece of ${name} from $1. See what it does, its price and who holds it.`,
  };
}

export default async function BrandPage({ params }: Props) {
  const r = await load(params);
  const name = nameOf(r);
  const now = r.price;
  // Shared by the sections below; a failure shows up inside the section that needed it.
  const tokens = api.tokens(r.id).catch(() => null);
  const points = api.chart(r.id).catch(() => null);

  return (
    <>
      <main>
        <PriceRoom>
          <Hills>
            <div className={WIDTH}>
              <BackLink className="bg-s2 max-lg:absolute" />
              <div className="flex flex-col items-center gap-3 text-center lg:mt-3 lg:flex-row lg:gap-8 lg:text-left">
                <span className="pop-in lg:text-[60px]">
                  <CompanyLogo src={r.image} name={name} brand={r.id} size="clamp(136px, 11vw, 152px)" />
                </span>
                <div>
                  <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.035em] lg:text-[34px]">
                    {name} <span className="font-semibold opacity-85">{r.symbol.toUpperCase()}</span>
                  </h1>
                  <LivePrice now={now} />
                </div>
              </div>
            </div>
          </Hills>
          <Sheet footer>
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_392px] lg:items-start lg:gap-6">
              <div className="flex flex-col gap-3.5 lg:gap-5">
                <Suspense fallback={<Skeleton className="h-68 w-full rounded-[32px]! lg:h-100" />}>
                  <Chart
                    id={r.id}
                    points={points}
                    name={name}
                    now={now}
                    surface={brandSurface(inCatalog(r.id)?.color)}
                  />
                </Suspense>

                <YourPosition brand={r.id} className="lg:hidden" />

                <Suspense fallback={<Skeleton className="h-36 w-full rounded-[28px]" />}>
                  <Facts id={r.id} tokens={tokens} />
                </Suspense>

                <section className="px-1.5 py-3 lg:max-w-170">
                  <h2 className="mb-1.5 text-[26px] font-extrabold tracking-[-0.03em] lg:text-[32px]">
                    What it does
                  </h2>
                  <Suspense fallback={<SkeletonLines lines={2} />}>
                    <About r={r} />
                  </Suspense>
                </section>

                <Suspense fallback={<Skeleton className="h-68 w-full rounded-[28px]" />}>
                  <News id={r.id} name={name} />
                </Suspense>

                <Card>
                  <h2 className="mb-1 text-[17px] font-semibold">Stock details</h2>
                  <Suspense fallback={<SkeletonLines lines={6} className="mt-3" />}>
                    <Details r={r} tokens={tokens} points={points} />
                  </Suspense>
                </Card>

                <p className="px-3 text-[13px] text-t2">
                  <CoinGeckoCredit lead="Company and price data from" />
                </p>
              </div>

              {/* Starts up on the hills, like the sign-in card of the welcome page. */}
              <aside className="sticky top-23 -mt-54 hidden gap-5 lg:grid">
                <YourPosition brand={r.id} />
                <Suspense fallback={<Skeleton className="h-120 w-full rounded-[28px]" />}>
                  <Buy r={r} name={name} tokens={tokens} beside />
                </Suspense>
              </aside>
            </div>
          </Sheet>
        </PriceRoom>
      </main>

      <Suspense>
        <Buy r={r} name={name} tokens={tokens} />
      </Suspense>
    </>
  );
}

async function About({ r }: { r: Brand }) {
  const ours = inCatalog(r.id)?.about;
  const text = ours ?? (await api.about(r.id).catch(() => null))?.text;
  return (
    <>
      <p className="text-[17px] leading-relaxed">
        {text ??
          `${r.name} is a listed company with the ticker ${r.symbol.toUpperCase()}. We haven't written about it yet.`}
      </p>
      {text && !ours && <p className="mt-1.5 text-[13px] text-t2">Written by AI. It can be wrong.</p>}
    </>
  );
}

type Loading<T> = Promise<T[] | null>;

async function Chart({
  id,
  points: loading,
  name,
  now,
  surface,
}: {
  id: string;
  surface: CSSProperties | undefined;
  points: Loading<Point>;
  name: string;
  now: number | null;
}) {
  const points = await loading;
  if (points && points.length > 1)
    return <PriceChart id={id} points={points} now={now} name={name} surface={surface} />;
  return (
    <Card>
      {points ? (
        <p className="text-t2">There is no price history for this stock yet.</p>
      ) : (
        <Retry what="The price history" />
      )}
    </Card>
  );
}

async function Details(p: { r: Brand; tokens: Loading<Token>; points: Loading<Point> }) {
  const { low, high, volume, marketCap } = p.r;
  const [tokens, points] = await Promise.all([p.tokens, p.points]);
  const year = points?.map((p) => p[1]) ?? [];
  const token = tokens?.[0];
  // A figure CoinGecko does not have is left out rather than shown as a dash or a zero.
  return (
    <dl className="divide-y divide-bd">
      {low != null && high != null && (
        <DetailRow label="Lowest and highest today">
          {price(low)} to {price(high)}
        </DetailRow>
      )}
      {year.length > 1 && (
        <DetailRow label="Lowest and highest in a year">
          {price(Math.min(...year))} to {price(Math.max(...year))}
        </DetailRow>
      )}
      {volume != null && <DetailRow label="Traded in 24 hours">{compactMoney(volume)}</DetailRow>}
      {marketCap != null && <DetailRow label="Held as tokens">{compactMoney(marketCap)}</DetailRow>}
      {token && (
        <>
          <DetailRow label="Token">
            {token.symbol} by {token.issuer}
          </DetailRow>
          <DetailRow label="Address on Solana">
            <a href={addressUrl(token.mint)} target="_blank" rel="noopener noreferrer" className="underline">
              {shortAddress(token.mint)}
            </a>
          </DetailRow>
        </>
      )}
    </dl>
  );
}

async function Facts({ id, tokens: loading }: { id: string; tokens: Loading<Token> }) {
  const tokens = await loading;
  if (!tokens) return <Card>The trading details didn&apos;t load. Refresh to try again.</Card>;
  if (!tokens.length)
    return (
      <Card>
        <h2 className="text-[17px] font-semibold">Not available here yet</h2>
        <p className="mt-1 text-t2">
          Nobody has put this stock on Solana, so ybrand can&apos;t buy it for you.
        </p>
      </Card>
    );
  const holders = tokens.reduce((n, t) => n + t.holders, 0);
  const cost = (await api.cost(id).catch(() => null))?.cost;
  const ease =
    cost === undefined
      ? { word: "Unknown", why: "The price check didn't load. Refresh to try again." }
      : cost === null
        ? {
            word: "Hard right now",
            why: "No fair offer for a $100 buy. It is easier while the US market is open.",
          }
        : {
            word: cost <= 0.005 ? "Easy" : cost <= 0.015 ? "Fairly easy" : "Harder",
            why: `Buying $100 costs about ${compactCents(cost * 100)} in price difference.`,
          };
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card>
        <h2 className="text-[14px] text-t2">People holding it</h2>
        <p className="text-[24px] font-bold tracking-tight tabular-nums">{nf(holders, 0)}</p>
        <p className="mt-0.5 text-[14px] text-t2">Solana wallets with this stock</p>
      </Card>
      <Card>
        <h2 className="text-[14px] text-t2">Buying and selling</h2>
        <p className="text-[24px] font-bold tracking-tight">{ease.word}</p>
        <p className="mt-0.5 text-[14px] text-t2">{ease.why}</p>
      </Card>
    </div>
  );
}

const compactCents = (usd: number) =>
  usd < 1 ? `${Math.max(1, Math.round(usd * 100))}¢` : compactMoney(usd);

const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

async function News({ id, name }: { id: string; name: string }) {
  const items = await api.news(id).catch(() => null);
  if (!items) return null;
  return (
    <Card>
      <h2 className="mb-1.5 text-[17px] font-semibold">In the news</h2>
      {items.length > 0 ? (
        <>
          <Suspense fallback={<SkeletonLines lines={3} className="mb-3" />}>
            <Brief id={id} />
          </Suspense>
          <ul className="-mx-2">
            {items.slice(0, 4).map((n) => (
              <li key={n.url}>
                <a
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-2xl px-2 py-2 transition hover:bg-hov"
                >
                  <span className="line-clamp-2 font-medium">{n.title}</span>
                  <span className="text-[14px] text-t2">
                    {n.source && `${n.source}, `}
                    {DAY.format(new Date(n.postedAt))}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-t2">No recent news about {name}.</p>
      )}
    </Card>
  );
}

/** What the headlines below it come down to. Without an answer from the AI the headlines stand on their own. */
async function Brief({ id }: { id: string }) {
  const text = (await api.brief(id).catch(() => null))?.text;
  if (!text) return null;
  return (
    <div className="mb-2 rounded-[20px] bg-s2 p-4">
      <p className="text-[17px] leading-relaxed">{text}</p>
      <p className="mt-1.5 text-[13px] text-t2">AI summary of the news. It can be wrong and is not advice.</p>
    </div>
  );
}

/** `beside` is the form next to the page on a computer; otherwise the button at the bottom of the screen. */
async function Buy({
  r,
  name,
  tokens: loading,
  beside,
}: {
  r: Brand;
  name: string;
  tokens: Loading<Token>;
  beside?: boolean;
}) {
  const best = (await loading)?.[0];
  if (!best) return null;
  const Form = beside ? BuyPanel : BuyBar;
  return (
    <Form brand={r.id} name={name} image={r.image} issuer={best.issuer} sharePrice={best.price ?? r.price} />
  );
}
