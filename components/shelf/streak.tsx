"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { RollingNumber } from "@/components/ui/rolling-number";
import { SAVES, useLocalText, writeLocal } from "@/lib/hooks/use-local-flag";
import { addDay, streakOf, type Streak } from "@/lib/streak";

/** Writes down that stock was really bought today. */
export const markSaved = (): void => writeLocal(SAVES, (text) => addDay(text, new Date()));

export function useStreak(): Streak {
  const [text] = useLocalText(SAVES);
  return useMemo(() => streakOf(text, new Date()), [text]);
}

/** The same flame leaning three ways. The points match, so one shape flows into the next. */
const OUTER = [
  "M32 3C34 15 52 24 52 44C52 58 43 67 32 67C21 67 12 58 12 44C12 35 17 31 20 24C22 30 24 31 26 31C28 22 27 12 32 3Z",
  "M27 5C31 16 53 26 53 45C53 58 43 67 32 67C21 67 11 58 11 45C11 37 15 33 17 27C20 32 23 32 25 32C27 23 25 14 27 5Z",
  "M37 5C36 16 51 23 51 43C51 58 43 67 32 67C21 67 13 58 13 43C13 34 19 30 23 22C23 29 26 30 28 30C31 22 32 13 37 5Z",
];
const MIDDLE = [
  "M33 27C35 35 45 39 45 51C45 60 39 65 32 65C25 65 19 60 19 51C19 43 29 38 33 27Z",
  "M29 29C33 36 45 41 45 52C45 60 39 65 32 65C25 65 19 60 19 52C19 45 27 39 29 29Z",
  "M37 29C36 36 44 39 44 50C44 60 39 65 32 65C25 65 20 60 20 50C20 42 31 39 37 29Z",
];
const CORE = [
  "M32 43C33 48 39 50 39 56C39 61 36 64 32 64C28 64 25 61 25 56C25 51 31 49 32 43Z",
  "M30 45C32 49 39 51 39 57C39 61 36 64 32 64C28 64 25 61 25 57C25 52 29 50 30 45Z",
  "M35 45C34 49 38 51 38 56C38 61 36 64 32 64C28 64 26 61 26 56C26 51 33 50 35 45Z",
];
const LAYERS = [
  { shapes: OUTER, lit: "#ff5a1f", seconds: 1.5 },
  { shapes: MIDDLE, lit: "#ff9d1f", seconds: 1.15 },
  { shapes: CORE, lit: "#ffe066", seconds: 0.9 },
];
const SPARKS = [
  { x: 20, size: 1.8, seconds: 1.7, delay: 0 },
  { x: 43, size: 1.4, seconds: 2.1, delay: 0.7 },
  { x: 33, size: 1.6, seconds: 1.9, delay: 1.2 },
];

/** Burns while the streak is alive, lower while this week still needs a buy, and is grey ash without one. */
function Flame({ streak, size }: { streak: Streak; size: number }) {
  const still = useReducedMotion();
  const lit = streak.weeks > 0;
  const moving = lit && !still;
  return (
    <svg viewBox="0 0 64 70" width={size} height={size} aria-hidden className="shrink-0 overflow-visible">
      <g
        className="transition-transform duration-500"
        style={{ transformOrigin: "32px 67px", transform: `scale(${lit && !streak.done ? 0.8 : 1})` }}
      >
        {LAYERS.map((l, i) => (
          <motion.path
            key={`${l.lit}-${moving}`}
            initial={{ d: l.shapes[0] }}
            animate={moving ? { d: [0, 1, 0, 2, 0].map((n) => l.shapes[n]!) } : undefined}
            transition={{ duration: l.seconds, repeat: Infinity, ease: "easeInOut" }}
            fill={lit ? l.lit : "var(--t3)"}
            opacity={lit ? 1 : 0.28 + i * 0.12}
          />
        ))}
        {moving &&
          SPARKS.map((s) => (
            <motion.circle
              key={s.x}
              cx={s.x}
              r={s.size}
              fill="#ff9d1f"
              initial={{ cy: 26, opacity: 0 }}
              animate={{ cy: [26, 8, -8], cx: [s.x, s.x + 3, s.x - 2], opacity: [0, 1, 0] }}
              transition={{ duration: s.seconds, delay: s.delay, repeat: Infinity, ease: "easeOut" }}
            />
          ))}
      </g>
    </svg>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** On the shelf: how many weeks in a row, and the last seven. */
export function StreakCard() {
  const s = useStreak();
  const hint = s.done
    ? "You're set for this week. Come back after Sunday."
    : s.weeks > 0
      ? s.left === 1
        ? "Buy a little today to keep it burning."
        : `Buy a little in the next ${s.left} days to keep it burning.`
      : "Buy a little of any brand, from $1, every week.";
  return (
    <Card aria-label="Saving streak" className="mt-6 flex items-center gap-4 p-4.5 lg:max-w-130">
      <Flame streak={s} size={76} />
      <div className="flex-1">
        {s.weeks > 0 ? (
          <h2 className="text-[22px] leading-tight font-extrabold tracking-[-0.03em]">
            <span className="sr-only">{plural(s.weeks, "week")} in a row</span>
            <span aria-hidden className="flex items-baseline gap-1.5">
              <span className="text-[34px] leading-none">
                <RollingNumber value={String(s.weeks)} />
              </span>
              {s.weeks === 1 ? "week" : "weeks"} in a row
            </span>
          </h2>
        ) : (
          <h2 className="text-[22px] leading-tight font-extrabold tracking-[-0.03em]">Light your streak</h2>
        )}
        <p className="mt-1 text-[15px] leading-snug text-t2">{hint}</p>
        <div className="mt-3 flex items-center gap-1.5">
          <span
            role="img"
            aria-label={`Bought in ${s.recent.filter(Boolean).length} of the last 7 weeks`}
            className="flex gap-1.5"
          >
            {s.recent.map((on, i) => (
              <motion.span
                key={i}
                className={`h-2.5 rounded-full ${i === 6 ? "w-6" : "w-2.5"} ${on ? "bg-[#ff5a1f]" : i === 6 ? "bg-s2 outline-1.5 outline-t3" : "bg-s2"}`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.1 + i * 0.05 }}
              />
            ))}
          </span>
          {s.best > s.weeks && <span className="ml-1.5 text-[13px] text-t2">Best {s.best}</span>}
        </div>
      </div>
    </Card>
  );
}

/** Beside "My shelf" on the home screen, only while there is a streak. */
export function StreakBadge() {
  const s = useStreak();
  if (!s.weeks) return null;
  return (
    <span className="flex items-center gap-0.5 text-[17px] font-extrabold tabular-nums">
      <Flame streak={s} size={24} />
      <span aria-hidden>{s.weeks}</span>
      <span className="sr-only">Saving streak: {plural(s.weeks, "week")} in a row</span>
    </span>
  );
}
