import { art } from "@/lib/welcome-art";

type Thing = { name: string; w: number; right: number; bottom: number; turn: number };

/** The balloons of the last welcome slide, among coins. In pixels from the bottom right corner. */
const THINGS: Thing[] = [
  { name: "coin-starbucks", w: 92, right: 28, bottom: 168, turn: 8 },
  { name: "coin-nike", w: 112, right: 330, bottom: 158, turn: -8 },
  { name: "o", w: 172, right: 298, bottom: -10, turn: -8 },
  { name: "n", w: 156, right: -8, bottom: -14, turn: 7 },
  { name: "w", w: 212, right: 122, bottom: -26, turn: 2 },
  { name: "coin-apple", w: 104, right: 236, bottom: -82, turn: 10 },
  { name: "coin-coca-cola", w: 92, right: 58, bottom: -76, turn: -6 },
];

/** They stand behind the edge of the sheet. A phone has the same picture, smaller. */
export const HomeArt = () => (
  <div
    aria-hidden
    className="pointer-events-none absolute -right-1 -bottom-2 origin-bottom-right scale-[.38] max-[380px]:scale-[.35] lg:right-3 lg:bottom-0 lg:scale-[.82]"
  >
    {THINGS.map((t, i) => (
      <span
        key={t.name}
        className="absolute"
        style={{ width: t.w, right: t.right, bottom: t.bottom, rotate: `${t.turn}deg` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art(t.name)}
          alt=""
          draggable={false}
          className="pop-in block w-full drop-shadow-[0_8px_12px_rgb(8_30_70/.35)]"
          style={{ animationDelay: `${i * 70}ms` }}
        />
      </span>
    ))}
  </div>
);
