import type { CSSProperties } from "react";
import { inCatalog } from "@/lib/catalog";
import { art } from "@/lib/welcome-art";

export const USDC_LOGO = "/brand/usdc.png";
/** Pictures that fill their square without a frame. */
const FRAMELESS = /finnhub_logo|-icon-|-official/;

/**
 * Round company logo; the first letter stands in when there is no picture. `size` is in pixels, or any CSS length. With
 * `brand`, companies in the catalogue show as their 3D coin.
 */
export function CompanyLogo({
  src,
  name,
  brand,
  size = 44,
}: {
  src: string | null;
  name: string;
  brand?: string | null;
  size?: number | string;
}) {
  if (brand && inCatalog(brand))
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={art(`coin-${brand}`)}
        alt=""
        loading="lazy"
        draggable={false}
        className="block shrink-0 object-contain drop-shadow-[0_3px_5px_rgb(8_20_50/.28)]"
        style={{ width: size, height: size }}
      />
    );
  return (
    <span
      className={`coin grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold ${src ? "bg-(--logo-bg,#fff)" : "bg-s2"}`}
      style={
        {
          width: size,
          height: size,
          "--u": typeof size === "number" ? `${size / 44}px` : `calc(${size} / 44)`,
        } as CSSProperties
      }
      aria-hidden
    >
      {src ? (
        // Issuers draw a badge frame into the picture's corners; the slight zoom pushes it outside the circle.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className={
            // A website's icon, or a logo we keep ourselves, comes in any shape, so it sits whole inside the white circle.
            src.startsWith("data:") || src.startsWith("/stocks/")
              ? "size-[64%] object-contain"
              : `size-full object-cover ${src === USDC_LOGO || FRAMELESS.test(src) ? "" : "scale-(--logo-zoom,1.42)"}`
          }
        />
      ) : (
        name[0]
      )}
    </span>
  );
}
