"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { SessionContext, SIGNED_OUT, type SessionState } from "@/components/wallet/session-context";

/** The Privy SDK is large and browser-only, so it loads after the page is already on screen. */
const PrivySession = dynamic(() => import("@/components/wallet/privy-session").then((m) => m.PrivySession), {
  ssr: false,
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<SessionState>(SIGNED_OUT);
  return (
    <SessionContext.Provider value={session}>
      {children}
      <PrivySession onChange={setSession} />
    </SessionContext.Provider>
  );
}
