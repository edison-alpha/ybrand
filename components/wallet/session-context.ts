"use client";

import { createContext, useContext } from "react";

/** What the rest of the app may know about the signed-in person. Wallet vendor details stay inside the provider. */
export type SessionState = {
  /** The auth SDK has finished loading. Until then show neither "sign in" nor an account. */
  ready: boolean;
  /** Solana address of the wallet made for this person, or null when signed out. */
  address: string | null;
  name: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Signs base64 transaction bytes and returns them signed, without sending. */
  sign: (transaction: string) => Promise<string>;
  /** Bearer token for ybrand's own API. */
  token: () => Promise<string | null>;
};

export const SIGNED_OUT: SessionState = {
  ready: false,
  address: null,
  name: null,
  signIn: async () => undefined,
  signOut: async () => undefined,
  sign: async () => {
    throw new Error("Sign in first.");
  },
  token: async () => null,
};

export const SessionContext = createContext<SessionState>(SIGNED_OUT);
export const useSession = (): SessionState => useContext(SessionContext);
