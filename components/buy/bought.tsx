"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { Plank } from "@/components/shelf/shelf";
import { useToast } from "@/components/shell/toast-provider";
import { Button } from "@/components/ui/button";
import { useDismiss } from "@/components/ui/modal";
import { SHELF, writeLocal } from "@/lib/hooks/use-local-flag";
import { addTo, parseShelf } from "@/lib/shelf";
import { txUrl } from "@/lib/solana";

/** When the falling coin touches the plank. */
const LAND_S = 0.42;

/** After a buy: the company's coin drops onto the shelf and sends up a ring. */
export function Bought(p: {
  brand: string;
  name: string;
  image: string | null;
  signature: string;
  titleId: string;
}) {
  const dismiss = useDismiss();
  const toast = useToast();
  const still = useReducedMotion();
  const { brand, name, image } = p;
  useEffect(() => {
    writeLocal(SHELF, (text) =>
      JSON.stringify(addTo(parseShelf(text), [{ brand, name, logo: image, product: null, fact: null }])),
    );
    const t = setTimeout(() => navigator.vibrate?.(25), LAND_S * 1000);
    return () => clearTimeout(t);
  }, [brand, name, image]);

  const share = async () => {
    const text = `I own a piece of ${name}. Be more than a customer.`;
    const url = `${window.location.origin}/brand/${brand}`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.show("Copied. Paste it anywhere.");
      }
    } catch (e) {
      // Closing the share sheet is not a failure.
      if (!(e instanceof DOMException && e.name === "AbortError"))
        toast.show("Sharing didn't work. Try again.", { error: true });
    }
  };

  return (
    <div className="flex flex-col items-center text-center" role="status">
      <div className="relative mt-4 w-full max-w-70">
        <div className="relative grid place-items-center">
          {!still && (
            <motion.span
              aria-hidden
              className="absolute size-28 rounded-full border-3 border-t1"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: [0, 0.6, 0], scale: [0.9, 1.05, 2] }}
              transition={{ duration: 0.7, times: [0, 0.15, 1], delay: LAND_S }}
            />
          )}
          <motion.span
            initial={still ? false : { y: -260, rotate: -70, filter: "grayscale(1)" }}
            animate={{ y: [-260, 0, -26, 0, -6, 0], rotate: 0, filter: "grayscale(0)" }}
            transition={{
              y: {
                duration: 1.05,
                times: [0, 0.4, 0.58, 0.76, 0.88, 1],
                ease: ["easeIn", "easeOut", "easeIn", "easeOut", "easeIn"],
              },
              rotate: { duration: LAND_S, ease: "easeIn" },
              filter: { duration: 0.4, delay: LAND_S },
            }}
          >
            <CompanyLogo src={image} name={name} brand={brand} size={128} />
          </motion.span>
        </div>
        <Plank />
      </div>
      <h2 id={p.titleId} className="mt-6 text-[28px] leading-tight font-bold tracking-tight text-balance">
        You own a piece of {name}
      </h2>
      <p className="mt-1 text-t2">It&apos;s on your shelf now.</p>
      <Button variant="primary" wide className="mt-6 rounded-full" onClick={() => void share()}>
        Share it
      </Button>
      <Link
        href="/shelf"
        className="mt-2.5 grid h-13 w-full place-items-center rounded-full bg-s2 text-base font-semibold transition active:scale-[.98]"
      >
        See my shelf
      </Link>
      <div className="mt-2 flex items-center gap-2 text-[14px] text-t2">
        <a
          href={txUrl(p.signature)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-3 underline"
        >
          Receipt
        </a>
        <button type="button" onClick={dismiss} className="px-4 py-3 underline">
          Close
        </button>
      </div>
    </div>
  );
}
