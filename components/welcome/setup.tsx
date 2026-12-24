"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState, type ReactNode } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { RollingNumber } from "@/components/ui/rolling-number";
import { Backdrop } from "@/components/welcome/backdrop";
import type { WelcomeBrand } from "@/components/welcome/slides";
import { Words } from "@/components/welcome/words";
import { DEFAULT_START, PICKS, START, useLocalText } from "@/lib/hooks/use-local-flag";

const STEPS = 3;
const MAX_START = 100;

/** After the first sign-in: brands, a starting amount, done. Both answers are used on the home and buy screens. */
export function Setup({
  brands,
  name,
  onDone,
}: {
  brands: WelcomeBrand[];
  name: string | null;
  onDone: (path: "/" | "/yours") => void;
}) {
  const [step, setStep] = useState(0);
  const [forward, setForward] = useState(true);
  const [saved, savePicks] = useLocalText(PICKS);
  const [start, saveStart] = useLocalText(START);
  const picks = saved ? saved.split(",") : [];
  const amount = Number(start) || DEFAULT_START;
  const go = (to: number) => {
    setForward(to > step);
    setStep(to);
  };

  return (
    <>
      <Backdrop />
      <div className="relative mt-20 flex min-h-[calc(100dvh-80px)] flex-col overflow-clip rounded-t-[40px] bg-bg px-5 pt-5 lg:my-12 lg:min-h-[calc(100dvh-96px)] lg:rounded-[40px]">
        <div className="flex h-11 items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              aria-label="Back"
              onClick={() => go(step - 1)}
              className="glass-flat grid size-11 shrink-0 place-items-center rounded-full transition active:scale-95"
            >
              <Icon name="chev-left" />
            </button>
          )}
          <div
            role="progressbar"
            aria-label="Setup"
            aria-valuemin={1}
            aria-valuemax={STEPS}
            aria-valuenow={step + 1}
            className="flex flex-1 gap-2"
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-s2">
                <motion.span
                  className="block h-full origin-left rounded-full bg-t1"
                  initial={false}
                  animate={{ scaleX: i <= step ? 1 : 0 }}
                  transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                />
              </span>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false} custom={forward}>
          <motion.div
            key={step}
            className="flex flex-1 flex-col"
            custom={forward}
            variants={{
              enter: (f: boolean) => ({ opacity: 0, x: f ? 40 : -40 }),
              here: { opacity: 1, x: 0 },
              leave: (f: boolean) => ({ opacity: 0, x: f ? -40 : 40 }),
            }}
            initial="enter"
            animate="here"
            exit="leave"
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {step === 0 ? (
              <Step
                title="Which brands do you use?"
                text="We'll put them first on your home screen."
                action={
                  <Button variant="primary" wide className="rounded-full" onClick={() => go(1)}>
                    {picks.length ? "Continue" : "Skip"}
                  </Button>
                }
              >
                <Picker
                  brands={brands}
                  picks={picks}
                  onToggle={(id) =>
                    savePicks((picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id]).join(","))
                  }
                />
              </Step>
            ) : step === 1 ? (
              <Step
                title="How big is your first piece?"
                text="We fill this in when you buy. You can change it every time."
                action={
                  <Button
                    variant="primary"
                    wide
                    className="rounded-full"
                    onClick={() => {
                      saveStart(String(amount));
                      go(2);
                    }}
                  >
                    Continue
                  </Button>
                }
              >
                <Ruler value={amount} onChange={(n) => saveStart(String(n))} />
              </Step>
            ) : (
              <Step
                title={`You're all set${name ? `, ${name.split(" ")[0]}` : ""}`}
                text="Add USDC when you're ready for your first piece. Until then, look around."
                action={
                  <>
                    <Button variant="primary" wide className="rounded-full" onClick={() => onDone("/")}>
                      See the brands
                    </Button>
                    <Button wide className="mt-2.5 rounded-full" onClick={() => onDone("/yours")}>
                      Add USDC
                    </Button>
                  </>
                }
              >
                <Finale
                  brands={picks.length ? brands.filter((b) => picks.includes(b.id)) : brands.slice(0, 5)}
                />
              </Step>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </>
  );
}

function Step(p: { title: string; text: string; action: ReactNode; children: ReactNode }) {
  return (
    <>
      <h1 className="mt-7 text-center text-[34px] leading-tight font-bold tracking-tight text-balance">
        <Words text={p.title} />
      </h1>
      <p className="mx-auto mt-2 max-w-85 text-center text-[17px] text-balance text-t2">{p.text}</p>
      <div className="flex flex-1 flex-col justify-center py-6">{p.children}</div>
      <div className="sticky bottom-0 -mx-5 bg-bg px-5 pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        {p.action}
      </div>
    </>
  );
}

export function Picker(p: {
  brands: Pick<WelcomeBrand, "id" | "name" | "image">[];
  picks: string[];
  onToggle: (id: string) => void;
  /** More beside each other where there is room. */
  wide?: boolean;
}) {
  return (
    <ul
      className={`grid grid-cols-3 gap-x-2 gap-y-4 ${p.wide ? "sm:grid-cols-5 md:grid-cols-7 lg:gap-y-5" : ""}`}
    >
      {p.brands.map((b, i) => {
        const on = p.picks.includes(b.id);
        return (
          <motion.li
            key={b.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 20, delay: Math.min(i, 14) * 0.025 }}
          >
            <button
              type="button"
              aria-pressed={on}
              onClick={() => p.onToggle(b.id)}
              className="flex w-full flex-col items-center gap-2 rounded-3xl py-1 transition active:scale-95"
            >
              <span className="relative">
                <motion.span
                  className="block rounded-full"
                  initial={false}
                  animate={{ scale: on ? 0.86 : 1 }}
                  transition={{ type: "spring", stiffness: 480, damping: 16 }}
                >
                  <CompanyLogo src={b.image} name={b.name} size={76} />
                </motion.span>
                <motion.span
                  className="absolute inset-0 rounded-full border-3 border-t1"
                  initial={false}
                  animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.8 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                />
                <AnimatePresence>
                  {on && (
                    <motion.span
                      className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-ac text-acink"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: "spring", stiffness: 520, damping: 20 }}
                    >
                      <Icon name="tick" size={16} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="line-clamp-1 text-[14px] font-semibold">{b.name.replace(/ \(.*/, "")}</span>
            </button>
          </motion.li>
        );
      })}
    </ul>
  );
}

const TICKS = 41;

/** A dollar dial: slide along the ticks and the figure rolls. The real control is a range input lying over them. */
export function Ruler({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const at = ((value - 1) / (MAX_START - 1)) * (TICKS - 1);
  return (
    <div>
      <p aria-hidden className="flex justify-center text-[96px] leading-none font-bold tracking-tight">
        <span className="leading-[1.2]">$</span>
        <RollingNumber value={String(value)} />
      </p>
      <div className="relative mt-8 flex h-20 items-center justify-between rounded-3xl px-3 has-focus-visible:outline-2 has-focus-visible:outline-t1">
        {Array.from({ length: TICKS }, (_, i) => {
          const near = Math.max(0, 1 - Math.abs(i - at) / 5);
          return (
            <motion.span
              key={i}
              className="h-14 w-[3px] rounded-full bg-t1"
              initial={false}
              animate={{ scaleY: 0.22 + near * 0.78, opacity: 0.35 + near * 0.65 }}
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
            />
          );
        })}
        <input
          type="range"
          aria-label="Starting amount in dollars"
          aria-valuetext={`$${value}`}
          min={1}
          max={MAX_START}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 size-full cursor-grab touch-pan-y opacity-0 active:cursor-grabbing"
        />
      </div>
      <div className="mt-1 flex justify-between px-3 text-[15px] text-t2">
        <span>$1</span>
        <span>${MAX_START}</span>
      </div>
    </div>
  );
}

const PIECES = 26;
/** Scattered but the same every time, so server and client agree and nothing reshuffles on a re-render. */
const scatter = (i: number, salt: number) =>
  (((Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453) % 1) + 1) % 1;

/** The chosen logos land in a row, and small copies of them burst up once and fall away. */
function Finale({ brands }: { brands: WelcomeBrand[] }) {
  const still = useReducedMotion();
  const row = brands.slice(0, 5);
  return (
    <div className="relative">
      <div className="flex justify-center">
        {row.map((b, i) => (
          <motion.span
            key={b.id}
            className="-mx-2 rounded-full border-4 border-bg"
            initial={{ y: -180, rotate: -30, opacity: 0 }}
            animate={{ y: 0, rotate: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 210, damping: 14, delay: 0.15 + i * 0.09 }}
          >
            <CompanyLogo src={b.image} name={b.name} size={76} />
          </motion.span>
        ))}
      </div>
      {!still && (
        <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
          {Array.from({ length: PIECES }, (_, i) => {
            const b = row[i % row.length]!;
            const x = (scatter(i, 1) - 0.5) * 440;
            const up = 280 + scatter(i, 2) * 380;
            return (
              <motion.span
                key={i}
                className="absolute bottom-24 left-1/2"
                initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                animate={{
                  x: [0, x * 0.8, x],
                  y: [0, -up, 260],
                  opacity: [1, 1, 0],
                  rotate: (scatter(i, 3) - 0.5) * 720,
                }}
                transition={{
                  duration: 2 + scatter(i, 4) * 0.8,
                  delay: 0.55,
                  times: [0, 0.38, 1],
                  ease: ["easeOut", "easeIn"],
                }}
              >
                <CompanyLogo src={b.image} name={b.name} size={18 + Math.round(scatter(i, 5) * 16)} />
              </motion.span>
            );
          })}
        </div>
      )}
    </div>
  );
}
