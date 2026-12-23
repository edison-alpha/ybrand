import type { CSSProperties } from "react";

export const USDC_LOGO = "/brand/usdc.png";

/** Round company logo; the first letter stands in when there is no picture. */
export function CompanyLogo({ src, name, size = 44 }: { src: string | null; name: string; size?: number }) {
  return (
    <span
      className={`coin grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold ${src ? "bg-(--logo-bg,#fff)" : "bg-s2"}`}
      style={{ width: size, height: size, "--u": `${size / 44}px` } as CSSProperties}
      aria-hidden
    >
      {src ? (
        // Issuers draw a badge frame into the picture's corners; the slight zoom pushes it outside the circle.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className={
            // A website's icon comes in any shape, so it sits whole inside the white circle.
            src.startsWith("data:")
              ? "size-[64%] object-contain"
              : `size-full object-cover ${src === USDC_LOGO ? "" : "scale-(--logo-zoom,1.42)"}`
          }
        />
      ) : (
        name[0]
      )}
    </span>
  );
}
