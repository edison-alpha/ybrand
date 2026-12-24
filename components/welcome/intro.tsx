"use client";

import { motion, useInView, useScroll, useTransform, type MotionValue } from "motion/react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/icon";
import { Logo } from "@/components/shell/logo";
import { ON_SKY } from "@/components/shell/page";
import { GoogleButton } from "@/components/wallet/google-button";
import { Backdrop } from "@/components/welcome/backdrop";
import { Drift } from "@/components/welcome/drift";
import { Movers } from "@/components/welcome/movers";
import {
  Behind,
  Dollar,
  First,
  Hold,
  Ready,
  Scan,
  Shelves,
  Stage,
  type WelcomeBrand,
} from "@/components/welcome/slides";
import { Words } from "@/components/welcome/words";
import { art } from "@/lib/welcome-art";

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
    title: "Meet who's behind it",
    text: "See what the company does and what a share costs right now.",
  },
  {
    title: "Start with just $1",
    text: "Pay in USDC, a digital dollar. We cover the network fee.",
  },
  {
    title: "Hold the button to buy",
    text: "It takes a second, so a stray tap never spends your money.",
  },
  {
    title: "Fill your own shelf",
    text: "Every brand you find lands here. It gets its colour when you own a piece.",
  },
  {
    title: "Ready when you are",
    text: "Sign in with Google and your wallet is made for you. No secret words to write down.",
  },
];

/** The login page: slides to swipe through, with Google sign-in always in reach below them. */
export function Intro({
  brands,
  signedIn,
  onLeave,
}: {
  brands: WelcomeBrand[];
  signedIn: boolean;
  onLeave: (path: "/" | "/yours") => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  const { scrollXProgress } = useScroll({ container: track });
  const place = useTransform(scrollXProgress, (p) => p * (SLIDES.length - 1));
  const [at, setAt] = useState(0);
  // The slides move on by themselves, unless stopped with the current dot, held by a finger or reached with the keyboard.
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const brand = (id: string) => brands.find((b) => b.id === id);
  const pictures = [
    <First key="first" />,
    <Scan key="scan" brand={brand("coca-cola")} />,
    <Behind key="behind" brands={brands} />,
    <Dollar key="dollar" brand={brand("apple")} />,
    <Hold key="hold" brand={brand("nike")} />,
    <Shelves key="shelves" />,
    <Ready key="ready" />,
  ];
  const go = (i: number) =>
    track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  return (
    <div style={ON_SKY} className="text-t1">
      <Backdrop progress={scrollXProgress} />
      <Drift progress={scrollXProgress} />
      <div className="relative flex h-dvh min-h-140 flex-col pt-[max(14px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] lg:grid lg:min-h-150 lg:grid-cols-[minmax(0,1fr)_calc(390px*var(--k))] lg:grid-rows-[minmax(0,calc(610px*var(--k)))_48px] lg:content-center lg:gap-x-[calc(clamp(48px,8vw,120px)*var(--k))] lg:px-8 lg:pt-14 lg:pb-16">
        <Logo className="mx-auto size-10 shrink-0 lg:absolute lg:top-7 lg:left-1/2 lg:size-10 lg:-translate-x-1/2 max-lg:[@media(max-height:700px)]:hidden" />
        <div
          ref={track}
          role="region"
          aria-label="What ybrand does"
          tabIndex={0}
          onTouchStart={() => setHeld(true)}
          onTouchEnd={() => setHeld(false)}
          onTouchCancel={() => setHeld(false)}
          onFocus={(e) => setHeld(e.currentTarget.matches(":focus-visible"))}
          onBlur={() => setHeld(false)}
          onScroll={(e) => {
            const el = e.currentTarget;
            setAt(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="relative flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain lg:mask-[linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SLIDES.map((s, i) => (
            <Slide key={s.title} title={s.title} text={s.text} index={i} at={place}>
              {pictures[i]}
            </Slide>
          ))}
        </div>

        <div className="flex items-center justify-center lg:gap-3">
          <Step label="Previous" icon="chev-left" off={at === 0} onClick={() => go(at - 1)} />
          <div className="flex">
            {SLIDES.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={s.title}
                aria-current={i === at}
                title={i === at ? (stopped ? "Play" : "Pause") : undefined}
                onClick={() => (i === at ? setStopped(!stopped) : go(i))}
                className="grid h-11 min-w-8 place-items-center px-1"
              >
                <motion.span
                  className="block h-2 overflow-hidden rounded-full bg-white/60 shadow-[0_1px_4px_rgb(8_30_70/.4)]"
                  initial={false}
                  animate={{ width: i === at ? 32 : 8 }}
                  transition={{ type: "spring", stiffness: 420, damping: 26 }}
                >
                  {i === at && (
                    <span
                      className="slide-time block h-full rounded-full bg-white"
                      style={{ animationPlayState: stopped || held ? "paused" : "running" }}
                      onAnimationEnd={() => go((at + 1) % SLIDES.length)}
                    />
                  )}
                </motion.span>
              </button>
            ))}
          </div>
          <Step label="Next" icon="chev-right" off={at === SLIDES.length - 1} onClick={() => go(at + 1)} />
        </div>

        <div className="relative lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center lg:[zoom:var(--k)]">
          <Movers brands={brands} />
          {/* Looks over the card's shoulder, and shows through its glass. */}
          <motion.img
            src={art("heart")}
            alt=""
            className="absolute -top-19 -right-3 hidden w-34 xl:-right-7 lg:block"
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 12 }}
            transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.7 }}
          />
          <motion.div
            className="glass-video relative px-5 max-lg:bg-transparent max-lg:shadow-none max-lg:backdrop-filter-none lg:rounded-[36px] lg:p-7"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 26, delay: 0.35 }}
          >
            <p className="mb-5 hidden text-center text-[24px] font-bold tracking-tight lg:block">
              {signedIn ? "You're signed in" : "Sign in to ybrand"}
            </p>
            {error && (
              <p role="alert" className="mb-3 text-center text-neg">
                {error}
              </p>
            )}
            {signedIn ? (
              <button
                type="button"
                onClick={() => onLeave("/")}
                className="h-13 w-full rounded-full bg-ac text-base font-semibold text-acink transition active:scale-[.98]"
              >
                See the brands
              </button>
            ) : (
              <GoogleButton label="Continue with Google" onError={setError} />
            )}
            <button
              type="button"
              onClick={() => onLeave(signedIn ? "/yours" : "/")}
              className="mt-2.5 h-13 w-full rounded-full bg-s2 text-base font-semibold transition hover:bg-white/28 active:scale-[.98]"
            >
              {signedIn ? "Open my wallet" : "Look around first"}
            </button>
            <p className="mt-3 text-center text-[13px] leading-snug text-t2">
              By continuing you agree to the{" "}
              <Link href="/terms" className="underline">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline">
                Privacy
              </Link>
            </p>
          </motion.div>
        </div>

        <p className="mt-3 flex shrink-0 items-center justify-center gap-1.5 text-[14px] font-semibold text-shadow-[0_1px_6px_rgb(8_30_20/.6)] lg:absolute lg:bottom-4 lg:left-1/2 lg:mt-0 lg:-translate-x-1/2 lg:gap-2 lg:text-[16px] lg:[zoom:var(--k)] max-lg:[@media(max-height:700px)]:hidden">
          Built on
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art("solana")} alt="" className="w-5 drop-shadow-[0_2px_3px_rgb(8_30_20/.45)] lg:w-6" />
          Solana
        </p>
      </div>
    </div>
  );
}

/** Arrows for a mouse, which cannot swipe. */
function Step(p: { label: string; icon: "chev-left" | "chev-right"; off: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={p.label}
      disabled={p.off}
      onClick={p.onClick}
      className="glass-video hidden size-12 place-items-center rounded-full transition active:scale-90 disabled:opacity-40 lg:grid"
    >
      <Icon name={p.icon} size={24} />
    </button>
  );
}

function Slide({
  title,
  text,
  index,
  at,
  children,
}: {
  title: string;
  text: string;
  index: number;
  at: MotionValue<number>;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.55 });
  const once = useInView(ref, { amount: 0.55, once: true });
  const Title = index === 0 ? "h1" : "h2";
  return (
    <div ref={ref} className="flex w-full shrink-0 snap-center snap-always flex-col">
      <div className="px-5 pt-3 text-center text-shadow-[0_2px_14px_rgb(8_40_100/.45)] lg:flex lg:h-[calc(176px*var(--k))] lg:flex-col lg:items-center lg:justify-end lg:pt-0">
        <Title className="mx-auto max-w-100 text-[42px] leading-[1.02] font-extrabold tracking-[-0.045em] text-balance lg:mx-0 lg:max-w-[calc(512px*var(--k))] lg:text-[calc(50px*var(--k))] [@media(max-height:700px)]:text-[34px]">
          <Words text={title} play={once} />
        </Title>
        <p className="mx-auto mt-2.5 max-w-85 text-[16px] leading-snug font-medium text-balance lg:max-w-[calc(400px*var(--k))] lg:text-[calc(18px*var(--k))]">
          {text}
        </p>
      </div>
      <div className="flex min-h-0 flex-1 py-3">
        <Stage at={at} index={index} seen={seen}>
          {children}
        </Stage>
      </div>
    </div>
  );
}
