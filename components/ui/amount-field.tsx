"use client";

import type { RefObject } from "react";
import { RollingNumber } from "@/components/ui/rolling-number";

/** The big dollar figure a person types into. The digits roll; the real field lies on top with only its caret showing. */
export function AmountField({
  value,
  onChange,
  autoFocus = true,
  field,
}: {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  field?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <label className="mt-5 flex items-center justify-center text-[56px] leading-none font-bold tracking-tight">
      <span className="sr-only">Amount in dollars</span>
      <span aria-hidden>$</span>
      <span className="relative">
        <RollingNumber value={value || "0"} />
        <input
          ref={field}
          autoFocus={autoFocus}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(e) => {
            const v = e.target.value.replace(",", ".");
            if (/^\d{0,6}(\.\d{0,2})?$/.test(v)) onChange(v);
          }}
          style={{ width: `${Math.max(1, value.length) + 0.5}ch` }}
          className="absolute inset-y-0 left-0 bg-transparent tracking-tight text-transparent tabular-nums caret-t1 outline-none selection:bg-s2 selection:text-transparent"
        />
      </span>
    </label>
  );
}
