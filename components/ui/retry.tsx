"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const EVERY_MS = 20_000;
const TRIES = 6;

/** Says what is missing and asks the server for it again by itself, a few times. */
export function Retry({ what }: { what: string }) {
  const router = useRouter();
  useEffect(() => {
    let left = TRIES;
    const timer = setInterval(() => {
      if (left-- > 0) router.refresh();
      else clearInterval(timer);
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [router]);
  return <p className="mt-1 text-t2">{what} is busy right now. It will appear here by itself in a moment.</p>;
}
