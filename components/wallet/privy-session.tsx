"use client";

import { PrivyProvider, useLoginWithOAuth, usePrivy } from "@privy-io/react-auth";
import { useSignTransaction, useWallets } from "@privy-io/react-auth/solana";
import { useEffect, useRef } from "react";
import { SIGNED_OUT, type SessionState } from "@/components/wallet/session-context";

const APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID;

const toBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));

/**
 * Google sign-in through Privy. Everyone gets a Solana wallet made for them, and it signs without wallet pop-ups. It
 * renders nothing: the session is reported up, so the page never waits for the SDK to load.
 */
export function PrivySession({ onChange }: { onChange: (s: SessionState) => void }) {
  if (!APP_ID) return <Unconfigured onChange={onChange} />;
  return (
    <PrivyProvider
      appId={APP_ID}
      clientId={process.env.NEXT_PUBLIC_PRIVY_CLIENT_ID || undefined}
      config={{
        loginMethods: ["google"],
        appearance: { walletChainType: "solana-only" },
        embeddedWallets: { showWalletUIs: false, solana: { createOnLogin: "all-users" } },
      }}
    >
      <Bridge onChange={onChange} />
    </PrivyProvider>
  );
}

function Unconfigured({ onChange }: { onChange: (s: SessionState) => void }) {
  useEffect(() => {
    onChange({
      ...SIGNED_OUT,
      ready: true,
      signIn: async () => {
        throw new Error("Sign-in isn't set up yet (NEXT_PUBLIC_PRIVY_APP_ID is missing).");
      },
    });
  }, [onChange]);
  return null;
}

function Bridge({ onChange }: { onChange: (s: SessionState) => void }) {
  const { ready, authenticated, user, logout, getAccessToken } = usePrivy();
  const { ready: walletsReady, wallets } = useWallets();
  const { signTransaction } = useSignTransaction();
  const { initOAuth } = useLoginWithOAuth();
  const wallet = authenticated ? wallets[0] : undefined;

  // Signed in while the wallet is still being made counts as loading, not as signed out.
  const settled = ready && (!authenticated || (walletsReady && !!wallet));
  const address = wallet?.address ?? null;
  const name = user?.google?.name ?? null;

  // Privy hands out new functions on every render, so they are read from here when called. Reporting them up as they
  // change would re-render this component and report again, without end.
  const latest = useRef({ wallet, logout, getAccessToken, signTransaction, initOAuth });
  useEffect(() => {
    latest.current = { wallet, logout, getAccessToken, signTransaction, initOAuth };
  });

  useEffect(() => {
    onChange({
      ready: settled,
      address,
      name,
      signIn: () => latest.current.initOAuth({ provider: "google" }),
      signOut: () => void latest.current.logout(),
      sign: async (transaction) => {
        const { wallet, signTransaction } = latest.current;
        if (!wallet) throw new Error("Sign in first.");
        const { signedTransaction } = await signTransaction({
          transaction: toBytes(transaction),
          wallet,
          chain: "solana:mainnet",
          options: { uiOptions: { showWalletUIs: false } },
        });
        return toBase64(signedTransaction);
      },
      token: () => latest.current.getAccessToken(),
    });
  }, [onChange, settled, address, name]);

  return null;
}
