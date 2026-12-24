import type { CSSProperties } from "react";

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** The text colour to use on `hex` and its contrast. White wins from 4.5, where it reads well. */
export function inkOn(hex: string): { ink: "255 255 255" | "0 0 0"; contrast: number } {
  const l = luminance(hex);
  const white = 1.05 / (l + 0.05);
  return white >= 4.5
    ? { ink: "255 255 255", contrast: white }
    : { ink: "0 0 0", contrast: (l + 0.05) / 0.05 };
}

/** Glass and text for a rise or a fall on a brand's colour: dark glass where white reads well, light glass elsewhere. */
const ON_DARK = { "--chip": "rgb(8 12 20 / 0.38)", "--up": "#8df2bd", "--down": "#ffc2c4" };
const ON_LIGHT = { "--chip": "rgb(255 255 255 / 0.5)", "--up": "#064a2a", "--down": "#8a0f18" };

/**
 * Makes an element a surface in the company's own colour. It sets the app's tokens again for everything inside, so
 * normal components (chart, buttons, prices) get a readable colour without knowing where they are. Rises and falls
 * get a piece of glass (components/ui/change.tsx), because green or red text alone would vanish on such a brand.
 */
export function brandSurface(hex: string | null | undefined): CSSProperties | undefined {
  if (!hex) return undefined;
  const { ink } = inkOn(hex);
  const solid = `rgb(${ink})`;
  return {
    background: hex,
    color: solid,
    // The logo loses its edge: same background, zoomed a little past the frame drawn into the picture.
    "--logo-bg": hex,
    "--logo-zoom": "1.42",
    "--bg": hex,
    "--s1": hex,
    "--t1": solid,
    "--t2": solid,
    "--t3": solid,
    "--pos": solid,
    "--neg": solid,
    "--s2": `rgb(${ink} / 0.18)`,
    ...(ink === "0 0 0" ? ON_LIGHT : ON_DARK),
    "--glass-clear": `rgb(${ink} / 0.16)`,
    "--rim": `rgb(${ink} / 0.2)`,
    "--rim-low": "transparent",
    "--drop": "transparent",
  } as CSSProperties;
}
