"use client";

import type { Prepared } from "@ybrand/sdk";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useSession } from "@/components/wallet/session-context";
import { api, messageOf } from "@/lib/api";

type Step = { at: "form" } | { at: "busy" } | { at: "done"; signature: string };

/**
 * `run` takes a call that prepares a transaction (api.order or api.transfer), has the person's wallet sign it and hands
 * it back for the fee signature and sending. Buy, swap and send all do this. `onDone` runs once the money has moved.
 */
export function useTransaction(onBusy?: (busy: boolean) => void) {
  const session = useSession();
  const client = useQueryClient();
  const [step, setStep] = useState<Step>({ at: "form" });
  const [error, setError] = useState<string | null>(null);

  const run = async (
    prepare: (wallet: string, token: string | null) => Promise<Prepared>,
    onDone?: () => void,
  ) => {
    setError(null);
    setStep({ at: "busy" });
    onBusy?.(true);
    try {
      if (!session.address) throw new Error("Sign in again to do this.");
      const token = await session.token();
      const p = await prepare(session.address, token);
      const r = await api.submit({ ...p, transaction: await session.sign(p.transaction) }, token);
      setStep({ at: "done", signature: r.signature });
      onDone?.();
    } catch (e) {
      setError(messageOf(e));
      setStep({ at: "form" });
    } finally {
      onBusy?.(false);
      void client.invalidateQueries({ queryKey: ["holdings"] });
    }
  };
  return { step, error, setError, run };
}
