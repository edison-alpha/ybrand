"use client";

import { useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useSession } from "@/components/wallet/session-context";
import { messageOf } from "@/lib/api";

/** Goes to Google and comes back to the same page signed in. */
export function GoogleButton({ label, onError }: { label: string; onError: (message: string) => void }) {
  const { ready, signIn } = useSession();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={!ready || busy}
      onClick={async () => {
        setBusy(true);
        try {
          await signIn();
        } catch (e) {
          onError(messageOf(e));
          setBusy(false);
        }
      }}
      className="flex h-13 w-full items-center justify-center gap-3 rounded-full bg-ac text-base font-semibold text-acink transition active:scale-[.98] disabled:opacity-60"
    >
      {busy ? <Spinner /> : <GoogleMark />}
      {label}
    </button>
  );
}

function GoogleMark() {
  return (
    <span className="grid size-7 place-items-center rounded-full bg-white">
      <svg viewBox="0 0 48 48" width="17" height="17" aria-hidden>
        <path
          fill="#EA4335"
          d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.500-4.800 7.200l7.700 6C44.400 38 47 32.100 47 24.600z"
        />
        <path
          fill="#FBBC05"
          d="M10.500 28.600c-.5-1.500-.8-3-.8-4.600s.3-3.100.8-4.600l-8-6.200C.900 16.500 0 20.100 0 24s.9 7.500 2.600 10.800l7.900-6.200z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.200C6.500 42.600 14.600 48 24 48z"
        />
      </svg>
    </span>
  );
}
