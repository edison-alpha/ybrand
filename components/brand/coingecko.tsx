import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

const HOME = "https://www.coingecko.com/";
/** The logo files are 512 x 89. */
const RATIO = 512 / 89;

/**
 * The CoinGecko API logo (the files CoinGecko publishes for the purpose). Both colourings are rendered and the theme
 * rules in styles/tokens.css show the one that reads on the current background.
 */
export function CoinGeckoLogo({ height = 14, className }: { height?: number; className?: string }) {
  const size = { height, width: Math.round(height * RATIO) };
  return (
    <>
      {/* eslint-disable @next/next/no-img-element */}
      <img
        className={cx("cg-on-light inline-block align-middle", className)}
        src="/brand/coingecko-on-light.png"
        alt="CoinGecko"
        {...size}
      />
      <img
        className={cx("cg-on-dark inline-block align-middle", className)}
        src="/brand/coingecko-on-dark.png"
        alt="CoinGecko"
        {...size}
      />
      {/* eslint-enable @next/next/no-img-element */}
    </>
  );
}

/**
 * Credit line for data that comes from CoinGecko: an optional lead-in ("Prices from"), the logo as a link to
 * CoinGecko, and optional trailing text such as the time the data was read.
 */
export function CoinGeckoCredit({
  lead,
  href = HOME,
  height = 14,
  className,
  children,
}: {
  lead?: ReactNode;
  href?: string;
  height?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <span className={cx("inline-flex flex-wrap items-center gap-x-1.5 gap-y-1", className)}>
      {lead}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center"
        aria-label="CoinGecko"
      >
        <CoinGeckoLogo height={height} />
      </a>
      {children}
    </span>
  );
}

/** Gecko mark and name on one line, for a value cell such as "Reference price". */
export function CoinGeckoName({ className }: { className?: string }) {
  return (
    <a
      href={HOME}
      target="_blank"
      rel="noopener noreferrer"
      className={cx("inline-flex items-center gap-1.5 hover:underline", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/coingecko-mark.svg" alt="" width={16} height={16} className="block shrink-0" />
      CoinGecko
    </a>
  );
}
