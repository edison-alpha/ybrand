"use client";

import { useId } from "react";
import { BOWL, GAP, STEM, WEIGHT } from "@/components/shell/logo";

/**
 * The logo writing itself while the app opens. Only CSS, so it plays before any script has loaded and always ends by
 * itself. The script in app/layout.tsx decides when. The welcome page has the
 * same moment built in, because there it also waits for the sign-in.
 */
export function Splash() {
  const cut = useId();
  return (
    <div aria-hidden className="splash">
      <svg
        viewBox="0 0 64 64"
        className="size-32 lg:size-40"
        fill="none"
        stroke="currentColor"
        strokeWidth={WEIGHT}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <mask id={cut} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" stroke="none" />
          <path d={STEM} stroke="#000" strokeWidth={WEIGHT + 2 * GAP} />
        </mask>
        <g mask={`url(#${cut})`}>
          <path className="splash-piece" pathLength={1} d={BOWL} />
        </g>
        <path className="splash-piece" pathLength={1} d={STEM} style={{ animationDelay: "0.3s" }} />
      </svg>
    </div>
  );
}
