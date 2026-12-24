"use client";

import { motion, useInView } from "motion/react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Logo } from "@/components/shell/logo";
import { RollingNumber } from "@/components/ui/rolling-number";
import { GoogleButton } from "@/components/wallet/google-button";
import { Words } from "@/components/welcome/words";
import { compactAmount, price } from "@/lib/format";

export type WelcomeBrand = { id: string; name: string; image: string | null; price: number | null };

const SLIDES = [
  {
    title: "Be more than a customer",
    text: "You already pay these companies every week. Now own a piece of them.",
  },
  {
    title: "See\u00a0it. Scan\u00a0it. Own\u00a0it.",
    text: "Point your camera at a can, a shoe or a logo and ybrand finds the company.",
  },
  {
    title: "Start with $1",
    text: "Sign in with Google and pay in USDC, a digital dollar. We cover the network fee.",
  },
];

/** The login page: three slides to swipe through, with Google sign-in always in reach below them. */
export function Intro({ brands, onSkip }: { brands: WelcomeBrand[]; onSkip: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const visuals = [
    <Cluster key="own" brands={brands} />,
    <Scan key="scan" brand={brands.find((b) => b.id === "nike") ?? brands[0]!} />,
    <Dollar key="dollar" brand={brands.find((b) => b.id === "apple") ?? brands[0]!} />,
  ];

  return (
    <div className="relative flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:content-center lg:gap-x-16 lg:px-8 pt-[max(16px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <Logo className="mx-auto size-11 shrink-0 lg:absolute lg:top-8 lg:left-1/2 lg:-translate-x-1/2 [@media(max-height:700px)]:hidden" />
      <div
        ref={track}
        role="region"
        aria-label="What ybrand does"
        tabIndex={0}
        onScroll={(e) => {
          const el = e.currentTarget;
          setAt(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="relative flex flex-1 lg:h-[min(660px,78vh)] snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SLIDES.map((s, i) => (
          <Slide key={s.title} title={s.title} text={s.text} main={i === 0}>
            {visuals[i]}
          </Slide>
        ))}
      </div>

      <div className="flex justify-center">
        {SLIDES.map((s, i) => (
          <button
            key={s.title}
            type="button"
            aria-label={s.title}
            aria-current={i === at}
            onClick={() =>
              track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" })
            }
            className="grid h-11 min-w-9 place-items-center px-1"
          >
            <motion.span
              className={`block h-2 rounded-full ${i === at ? "bg-t1" : "bg-t3"}`}
              initial={false}
              animate={{ width: i === at ? 26 : 8, opacity: i === at ? 1 : 0.55 }}
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
            />
          </button>
        ))}
      </div>

      <motion.div
        className="glass px-5 pt-2 max-lg:bg-transparent max-lg:shadow-none max-lg:backdrop-filter-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center lg:rounded-[40px] lg:p-8"
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 26, delay: 0.35 }}
      >
        <p className="mb-6 hidden text-center text-[26px] font-bold tracking-tight lg:block">
          Sign in to ybrand
        </p>
        {error && (
          <p role="alert" className="mb-3 text-center text-neg">
            {error}
          </p>
        )}
        <GoogleButton label="Continue with Google" onError={setError} />
        <button
          type="button"
          onClick={onSkip}
          className="glass-flat mt-2.5 h-13 w-full rounded-full text-base font-semibold transition lg:bg-s2 lg:shadow-none active:scale-[.98]"
        >
          Look around first
        </button>
        <p className="mt-3 text-center text-[13px] text-t2">
          You buy a token that follows the share price, with no voting rights. Prices can fall. Not offered to
          people in the US and some other countries.{" "}
          <Link href="/about" className="underline">
            How it works
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

function Slide({
  title,
  text,
  main,
  children,
}: {
  title: string;
  text: string;
  main: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.6, once: true });
  const Title = main ? "h1" : "h2";
  return (
    <div ref={ref} className="flex w-full shrink-0 snap-center snap-always flex-col px-5">
      <div className="grid min-h-60 flex-1 [@media(max-height:700px)]:min-h-52 place-items-center">
        {seen && children}
      </div>
      <div className="min-h-40 text-center [@media(max-height:700px)]:min-h-28">
        <Title className="text-[40px] leading-[1.08] lg:text-[56px] [@media(max-height:700px)]:text-[30px] font-bold tracking-tight text-balance">
          <Words text={title} play={seen} />
        </Title>
        <p className="mx-auto mt-3 max-w-85 text-[17px] text-balance text-t2 lg:max-w-105 lg:text-[19px]">
          {text}
        </p>
      </div>
    </div>
  );
}

/** Where each logo sits, as a share of the box, and how big it is. Placed by hand so none of them touch. */
const SPOTS = [
  { x: 50, y: 46, size: 104 },
  { x: 20, y: 30, size: 72 },
  { x: 80, y: 28, size: 76 },
  { x: 21, y: 67, size: 80 },
  { x: 79, y: 68, size: 70 },
  { x: 50, y: 10, size: 56 },
  { x: 50, y: 85, size: 60 },
];

function Cluster({ brands }: { brands: WelcomeBrand[] }) {
  return (
    <div className="relative size-80 [@media(max-height:700px)]:-my-12 [@media(max-height:700px)]:scale-[.7]">
      {brands.slice(0, SPOTS.length).map((b, i) => {
        const s = SPOTS[i]!;
        return (
          <motion.div
            key={b.id}
            className="absolute rounded-full shadow-pop"
            style={{ left: `${s.x}%`, top: `${s.y}%`, x: "-50%", y: "-50%" }}
            // Each one flies out of the middle to its place.
            initial={{ scale: 0, left: "50%", top: "46%" }}
            animate={{ scale: 1, left: `${s.x}%`, top: `${s.y}%` }}
            whileTap={{ scale: 1.15 }}
            transition={{ type: "spring", stiffness: 170, damping: 15, delay: 0.12 + i * 0.05 }}
          >
            <CompanyLogo src={b.image} name={b.name} size={s.size} />
          </motion.div>
        );
      })}
    </div>
  );
}

const CORNERS = [
  "top-0 left-0 rounded-tl-[36px] border-t-4 border-l-4",
  "top-0 right-0 rounded-tr-[36px] border-t-4 border-r-4",
  "bottom-0 left-0 rounded-bl-[36px] border-b-4 border-l-4",
  "right-0 bottom-0 rounded-br-[36px] border-r-4 border-b-4",
];

/** The camera frame closing in on a logo, then the match. */
function Scan({ brand }: { brand: WelcomeBrand }) {
  return (
    <div className="relative grid size-56 place-items-center">
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.35, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 17, delay: 0.15 }}
      >
        {CORNERS.map((c) => (
          <span key={c} className={`absolute size-14 border-t1 ${c}`} />
        ))}
      </motion.div>
      <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <CompanyLogo src={brand.image} name={brand.name} size={124} />
      </motion.div>
      <motion.div
        className="glass absolute -bottom-5 flex items-center gap-3 rounded-full py-2.5 pr-5 pl-4 whitespace-nowrap"
        initial={{ y: 26, scale: 0.8, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.7 }}
      >
        <b className="text-[17px] font-semibold">{brand.name}</b>
        {brand.price != null && <span className="text-t2 tabular-nums">{price(brand.price)}</span>}
      </motion.div>
    </div>
  );
}

function Dollar({ brand }: { brand: WelcomeBrand }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true });
  return (
    <div ref={ref} className="text-center">
      <p className="flex justify-center text-[128px] leading-none font-bold tracking-tight">
        <span className="sr-only">$1</span>
        <span aria-hidden className="leading-[1.2]">
          $
        </span>
        <RollingNumber value={seen ? "1" : "9"} />
      </p>
      {brand.price != null && (
        <motion.p
          className="glass-flat mt-4 inline-flex items-center gap-2.5 rounded-full py-2 pr-5 pl-2 text-[15px] font-semibold tabular-nums"
          initial={{ y: 20, scale: 0.85, opacity: 0 }}
          animate={{ y: 0, scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.5 }}
        >
          <CompanyLogo src={brand.image} name={brand.name} size={32} />
          {compactAmount(1 / brand.price)} of an {brand.name} share
        </motion.p>
      )}
    </div>
  );
}
