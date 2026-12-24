"use client";

import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { createContext, useContext, type ReactNode } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Icon } from "@/components/icons/icon";
import { compactAmount, pct, price } from "@/lib/format";
import { art } from "@/lib/welcome-art";

export type WelcomeBrand = {
  id: string;
  name: string;
  image: string | null;
  price: number | null;
  change: number | null;
};

/** Where the slides are, counted in slides, and what the pieces on one slide need to know about it. */
type Scene = { at: MotionValue<number>; index: number; seen: boolean };
const SceneContext = createContext<Scene | null>(null);

/**
 * The room for one slide's picture. Everything in it is measured in cqmin (a hundredth of its shorter side) from the
 * middle, so a composition keeps its shape on every screen.
 */
export function Stage({ children, ...scene }: Scene & { children: ReactNode }) {
  return (
    <SceneContext.Provider value={scene}>
      <div className="relative [container-type:size] min-h-0 flex-1">{children}</div>
    </SceneContext.Provider>
  );
}

/**
 * One thing on the stage. It springs up when the slide arrives, moves a little faster or slower than the slide by
 * `depth`, and wobbles when tapped. `edge` hangs it on the border with the next slide, so half of it already shows.
 */
function Piece({
  x,
  y,
  w,
  turn = 0,
  depth = 0,
  delay = 0,
  edge,
  children,
}: {
  x: number;
  y: number;
  w: number;
  turn?: number;
  depth?: number;
  delay?: number;
  edge?: boolean;
  children: ReactNode;
}) {
  const { at, index, seen } = useContext(SceneContext)!;
  const still = useReducedMotion();
  const shift = useTransform(at, (p) => (still ? 0 : (index - p) * depth * 100));
  const on = seen || edge;
  return (
    <motion.div
      // Beside the sign-in card the slides end in the middle of the screen, where half a thing looks broken.
      className={edge ? "absolute lg:hidden" : "absolute"}
      style={{
        left: edge ? "100%" : `calc(50% + ${x}cqmin)`,
        top: `calc(50% + ${y}cqmin)`,
        width: `${w}cqmin`,
        marginLeft: `${w / -2}cqmin`,
        x: shift,
      }}
    >
      <motion.div
        initial={{ scale: 0, rotate: turn - 40, y: "-50%" }}
        animate={{ scale: on ? 1 : 0, rotate: on ? turn : turn - 40, y: "-50%" }}
        whileTap={{ scale: 1.12, rotate: turn + 10 }}
        transition={{ type: "spring", stiffness: 210, damping: 14, delay: on ? delay : 0 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

function Art({ name, ...at }: { name: string } & Omit<Parameters<typeof Piece>[0], "children">) {
  return (
    <Piece {...at}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art(name)}
        alt=""
        draggable={false}
        className="block w-full drop-shadow-[0_1.6cqmin_2.4cqmin_rgb(8_30_70/.35)] select-none"
      />
    </Piece>
  );
}

/** Words on a picture: white, on dark frosted glass. */
const PILL =
  "glass-video flex items-center justify-center gap-[2cqmin] rounded-full px-[4cqmin] py-[2.4cqmin] text-[5cqmin] font-semibold whitespace-nowrap";

/** ybrand's own sign first, the companies around it. */
export function First() {
  return (
    <>
      <Art name="coin-starbucks" x={43} y={-34} w={19} turn={8} depth={0.5} delay={0.4} />
      <Art name="coin-nike" x={-42} y={-32} w={20} turn={-8} depth={0.35} delay={0.32} />
      <Art name="y" x={0} y={-1} w={66} turn={-4} depth={0.1} delay={0.05} />
      <Art name="coin-apple" x={-37} y={30} w={19} turn={10} depth={0.55} delay={0.48} />
      <Art name="coin-coca-cola" x={39} y={27} w={18} turn={-6} depth={0.4} delay={0.54} />
      <Art name="burst" edge x={0} y={-37} w={26} depth={0.3} />
    </>
  );
}

export function Scan({ brand }: { brand: WelcomeBrand | undefined }) {
  return (
    <>
      <Art name="can" x={0} y={-3} w={43} turn={4} depth={0.12} delay={0.05} />
      <Art name="corners" x={0} y={-3} w={88} depth={0.05} delay={0.3} />
      {brand && (
        <Piece x={0} y={41} w={90} depth={0.35} delay={0.6}>
          <div className="flex justify-center">
            <span className={PILL}>
              <Icon name="tick" className="size-[5.4cqmin]!" />
              {brand.name}
              {brand.price != null && <span className="tabular-nums opacity-85">{price(brand.price)}</span>}
            </span>
          </div>
        </Piece>
      )}
      <Art name="coin-coca-cola" edge x={0} y={8} w={22} turn={10} depth={0.3} />
    </>
  );
}

/** The real list with real prices, floating over the hills. */
export function Behind({ brands }: { brands: WelcomeBrand[] }) {
  return (
    <>
      {brands.slice(0, 5).map((b, i) => (
        <Piece
          key={b.id}
          x={i % 2 ? 2.5 : -2.5}
          y={-39 + i * 18.5}
          w={100}
          depth={0.08 + i * 0.07}
          delay={0.05 + i * 0.08}
        >
          <div className="flex items-center gap-[3.4cqmin] rounded-[5cqmin] bg-white p-[2.6cqmin] pr-[4.5cqmin] text-[#101218] shadow-[0_2cqmin_5cqmin_rgb(8_30_70/.28)]">
            <CompanyLogo src={b.image} name={b.name} size="12cqmin" />
            <span className="flex-1 truncate text-[5.6cqmin] font-bold tracking-tight">
              {b.name.replace(/ \(.*/, "")}
            </span>
            {b.price != null && (
              <span className="text-right text-[5cqmin] leading-tight font-semibold tabular-nums">
                {price(b.price)}
                {b.change != null && (
                  <span
                    className={`block text-[4cqmin] ${b.change < 0 ? "text-[#b3202a]" : "text-[#0b6b3f]"}`}
                  >
                    {pct(b.change, 1)}
                  </span>
                )}
              </span>
            )}
          </div>
        </Piece>
      ))}
      <Art name="pillow-up" edge x={0} y={37} w={18} turn={8} depth={0.3} />
    </>
  );
}

export function Dollar({ brand }: { brand: WelcomeBrand | undefined }) {
  return (
    <>
      <Art name="dollar" x={-19} y={-6} w={51} turn={-6} depth={0.12} delay={0.05} />
      <Art name="one" x={24} y={-6} w={38} turn={6} depth={0.2} delay={0.16} />
      <Art name="coin-apple" x={-43} y={-38} w={20} turn={10} depth={0.5} delay={0.42} />
      {brand?.price != null && (
        <Piece x={0} y={41} w={100} depth={0.3} delay={0.55}>
          <div className="flex justify-center">
            <span className={PILL}>
              {compactAmount(1 / brand.price)} of an {brand.name} share
            </span>
          </div>
        </Piece>
      )}
      <Art name="coin-netflix" edge x={0} y={35} w={24} turn={-8} depth={0.3} />
    </>
  );
}

/** The buy sheet as it is in the app, inside a swimming ring. The button fills once when the slide arrives. */
export function Hold({ brand }: { brand: WelcomeBrand | undefined }) {
  const { seen } = useContext(SceneContext)!;
  const amount = 5;
  return (
    <>
      <Piece x={-3} y={1} w={52} turn={7} depth={0.08} delay={0.05}>
        <div className="relative">
          <div className="absolute inset-x-[11%] inset-y-[6%] flex flex-col items-center justify-center rounded-[8cqmin] bg-white px-[3cqmin] text-center text-[#101218]">
            {brand && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={art(`coin-${brand.id}`)} alt="" className="w-[16cqmin]" />
            )}
            <p className="mt-[2cqmin] text-[4.4cqmin] font-semibold">Buy {brand?.name ?? "a piece"}</p>
            <p className="mt-[2.5cqmin] text-[14cqmin] leading-none font-bold tracking-tight">${amount}</p>
            {brand?.price != null && (
              <p className="mt-[2cqmin] text-[3.5cqmin] text-[#3f434e]">
                {compactAmount(amount / brand.price)} of a share
              </p>
            )}
            <div className="relative mt-[6cqmin] w-full overflow-hidden rounded-full bg-[#1434cb] py-[3cqmin] text-[3.9cqmin] font-semibold text-white">
              <motion.span
                className="absolute inset-0 origin-left bg-[#0b8f55]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: seen ? 1 : 0 }}
                transition={seen ? { duration: 0.9, ease: "linear", delay: 0.75 } : { duration: 0 }}
              />
              <span className="relative">Hold to buy ${amount}</span>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art("ring")} alt="" draggable={false} className="relative block w-full select-none" />
        </div>
      </Piece>
      <Art name="pillow-check" x={31} y={29} w={32} turn={6} depth={0.4} delay={1.65} />
      <Art name="coin-mcdonald-s" x={-41} y={-24} w={24} turn={-8} depth={0.5} delay={0.3} />
      <Art name="pillow-heart" edge x={0} y={-43} w={23} turn={-8} depth={0.3} />
    </>
  );
}

/** Two boards of coins: in colour what is owned, grey what is not. The same picture as the shelf in the app. */
export function Shelves() {
  const rows = [
    ["coin-nike", "coin-starbucks", "coin-disney"],
    ["coin-coca-cola", "coin-tesla", "coin-netflix"],
  ];
  const owned = 4;
  return (
    <>
      {rows.map((row, r) => (
        <div key={r}>
          <Piece x={0} y={-2 + r * 42} w={104} depth={0.05} delay={0.05 + r * 0.1}>
            <span className="block h-[4.4cqmin] rounded-full bg-white shadow-[inset_0_-1cqmin_1.4cqmin_rgb(20_50_110/.28),0_2.4cqmin_4cqmin_rgb(8_30_70/.32)]" />
          </Piece>
          {row.map((name, i) => {
            const n = r * 3 + i;
            return (
              <Piece
                key={name}
                x={-34 + i * 34}
                y={-19 + r * 42}
                w={30}
                depth={0.1 + i * 0.06}
                delay={0.2 + n * 0.08}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={art(name)}
                  alt=""
                  draggable={false}
                  className={`block w-full select-none ${n < owned ? "" : "opacity-75 grayscale"}`}
                />
              </Piece>
            );
          })}
        </div>
      ))}
      <Art name="heart" edge x={0} y={-45} w={23} turn={6} depth={0.3} />
    </>
  );
}

export function Ready() {
  return (
    <>
      <Art name="pillow-heart" x={-33} y={-33} w={20} turn={-8} depth={0.35} delay={0.32} />
      <Art name="coin-ybrand" x={25} y={-34} w={23} turn={8} depth={0.5} delay={0.4} />
      <Art name="o" x={-35} y={2} w={39} turn={-8} depth={0.1} delay={0.05} />
      <Art name="n" x={37} y={3} w={35} turn={7} depth={0.14} delay={0.21} />
      <Art name="w" x={1} y={6} w={48} turn={2} depth={0.2} delay={0.13} />
      <Art name="pillow-check" x={-14} y={37} w={24} turn={-6} depth={0.55} delay={0.48} />
      <Art name="dollar" x={27} y={36} w={17} turn={8} depth={0.4} delay={0.54} />
    </>
  );
}
