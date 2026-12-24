"use client";

import { ApiError } from "@ybrand/sdk";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { markSaved } from "@/components/shelf/streak";
import { useSession } from "@/components/wallet/session-context";
import { api, messageOf } from "@/lib/api";
import { RECEIPTS, SHELF, writeLocal } from "@/lib/hooks/use-local-flag";
import { changeReceipt, parseReceipts, type Buy, type SavedReceipt } from "@/lib/receipts";
import { addTo, parseShelf } from "@/lib/shelf";

/** How long a pretend buy takes. */
const PRACTICE_MS = 900;

export const editReceipt = (id: string, change: (r: SavedReceipt) => SavedReceipt): void =>
  writeLocal(RECEIPTS, (text) => JSON.stringify(changeReceipt(parseReceipts(text), id, change)));

/**
 * Buys the companies of a receipt one after another. Every step is written down before the next one starts, so closing
 * the page in the middle never leads to buying the same thing twice.
 */
export function useBasket(id: string) {
  const session = useSession();
  const client = useQueryClient();
  const [now, setNow] = useState<string | null>(null);
  const running = useRef(false);

  const mark = (brand: string, change: Partial<Buy>) =>
    editReceipt(id, (r) => ({
      ...r,
      buys: r.buys.map((b) => (b.brand === brand ? { ...b, ...change } : b)),
    }));

  const one = async (buy: Buy, practice: boolean) => {
    if (practice) {
      await new Promise((done) => setTimeout(done, PRACTICE_MS));
      return mark(buy.brand, { state: "done" });
    }
    let sent = false;
    try {
      if (!session.address) throw new Error("Sign in again to do this.");
      const token = await session.token();
      const order = { from: "usdc", to: buy.brand, usd: buy.usd, wallet: session.address };
      const p = await api.order(order, token);
      const transaction = await session.sign(p.transaction);
      mark(buy.brand, { state: "unknown", error: null });
      sent = true;
      const { signature } = await api.submit({ ...p, transaction }, token);
      mark(buy.brand, { state: "done", signature });
      markSaved();
      const { brand, name, image } = buy;
      writeLocal(SHELF, (text) =>
        JSON.stringify(addTo(parseShelf(text), [{ brand, name, logo: image, product: null, fact: null }])),
      );
    } catch (e) {
      const lost = sent && (!(e instanceof ApiError) || e.status === 0 || e.status === 504);
      mark(buy.brand, { state: lost ? "unknown" : "failed", error: messageOf(e) });
    }
  };

  const run = async (buys: Buy[], practice: boolean) => {
    if (running.current) return;
    running.current = true;
    try {
      for (const buy of buys) {
        setNow(buy.brand);
        await one(buy, practice);
      }
    } finally {
      running.current = false;
      setNow(null);
      if (!practice) void client.invalidateQueries({ queryKey: ["holdings"] });
    }
  };

  return {
    /** The company being bought right now. */
    now,
    start: (buys: Buy[], practice: boolean) => {
      if (running.current) return;
      editReceipt(id, (r) => ({ ...r, buys, practice, boughtAt: Date.now() }));
      void run(buys, practice);
    },
    /** Tries again what moved no money. */
    again: (r: SavedReceipt) =>
      void run(
        r.buys.filter((b) => b.state === "failed" || b.state === "waiting"),
        r.practice,
      ),
  };
}
