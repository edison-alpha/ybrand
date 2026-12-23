"use client";

import { useRouter } from "next/navigation";
import { startTransition, useCallback, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  // reset() alone re-renders the failed result; the refresh makes the server load it again.
  const again = useCallback(
    () =>
      startTransition(() => {
        router.refresh();
        reset();
      }),
    [router, reset],
  );
  useEffect(() => {
    const timer = setTimeout(again, 15_000);
    return () => clearTimeout(timer);
  }, [again]);

  return (
    <main className="mx-auto max-w-120 px-4 pt-32 text-center">
      <Card>
        <h1 className="text-[22px] font-bold tracking-tight">This page didn&apos;t load</h1>
        <p className="mt-1.5 mb-5 text-t2">
          Our price source is busy. We&apos;ll try again by ourselves in a few seconds.
        </p>
        <Button variant="primary" wide className="rounded-full" onClick={again}>
          Try again
        </Button>
      </Card>
    </main>
  );
}
