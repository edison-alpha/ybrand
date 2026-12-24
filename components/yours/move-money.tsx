"use client";

import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import type { Holdings } from "@ybrand/sdk";
import { CompanyLogo, USDC_LOGO } from "@/components/brand/company-logo";
import { useLogos } from "@/components/brand/use-logos";
import { Icon } from "@/components/icons/icon";
import { markSaved } from "@/components/shelf/streak";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { SuccessTick, TitledModal, useDismiss, WaitState } from "@/components/ui/modal";
import { useTransaction } from "@/components/wallet/use-transaction";
import { parseUsd } from "@/lib/amount";
import { api } from "@/lib/api";
import { CATALOG, inCatalog } from "@/lib/catalog";
import { money, shortAddress } from "@/lib/format";
import { isAddress, txUrl } from "@/lib/solana";

const USDC = "usdc";
/** Below a cent there is nothing worth moving. */
const DUST = 0.01;

/** A typed amount, or everything there is. `max` is what the chosen balance is worth. */
function useAmount(max: number) {
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const floor = Math.floor(max * 100) / 100;
  const typed = parseUsd(text);
  return {
    text: all ? String(floor) : text,
    all,
    usd: all ? floor : typed,
    /** For the API. The form stays closed while there is no amount. */
    wanted: { usd: (all ? floor : typed) ?? 0, all },
    over: !all && typed != null && typed > max,
    type: (v: string) => {
      setAll(false);
      setText(v);
    },
    useAll: () => setAll(true),
    reset: () => {
      setAll(false);
      setText("");
    },
  };
}

function Have({ amount, max, of }: { amount: ReturnType<typeof useAmount>; max: number; of: string }) {
  return (
    <div className="mt-3 flex min-h-11 items-center justify-center gap-2.5 text-t2">
      <span className={`tabular-nums ${amount.over ? "text-neg" : ""}`}>
        You have {money(max)} {of}
      </span>
      <Button className="rounded-full" aria-pressed={amount.all} onClick={amount.useAll}>
        All
      </Button>
    </div>
  );
}

function Done({ title, signature }: { title: string; signature: string }) {
  const dismiss = useDismiss();
  return (
    <div className="flex flex-col items-center gap-3 pt-2 text-center" role="status">
      <SuccessTick size={64} />
      <p className="text-[22px] font-bold tracking-tight">{title}</p>
      <a href={txUrl(signature)} target="_blank" rel="noopener noreferrer" className="text-t2 underline">
        See the receipt on Solana
      </a>
      <Button variant="primary" wide className="mt-3 rounded-full" onClick={dismiss}>
        Done
      </Button>
    </div>
  );
}

function Nothing({ what, onAdd }: { what: string; onAdd: () => void }) {
  return (
    <>
      <p className="mb-5 text-[17px] text-t2">You have nothing to {what} yet. Add some USDC first.</p>
      <Button variant="primary" wide className="rounded-full" onClick={onAdd}>
        Add USDC
      </Button>
    </>
  );
}

function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-4 text-center text-neg">
      {children}
    </p>
  );
}

type Props = { data: Holdings; onClose: () => void; onAdd: () => void };

/** Sends USDC to any Solana wallet. */
export function Send({ data, onClose, onAdd }: Props) {
  const tx = useTransaction();
  const amount = useAmount(data.usdc);
  const [to, setTo] = useState("");
  const good = isAddress(to);

  return (
    <TitledModal title="Send USDC" onClose={onClose} locked={tx.step.at === "busy"}>
      {tx.step.at === "busy" ? (
        <WaitState title={`Sending ${money(amount.usd ?? 0)}`} hint="This takes a few seconds." />
      ) : tx.step.at === "done" ? (
        <Done title={`Sent to ${shortAddress(to)}`} signature={tx.step.signature} />
      ) : data.usdc < DUST ? (
        <Nothing what="send" onAdd={onAdd} />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void tx.run((wallet, token) => api.transfer({ to, ...amount.wanted, wallet }, token));
          }}
        >
          <AmountField value={amount.text} onChange={amount.type} />
          <Have amount={amount} max={data.usdc} of="USDC" />
          <label className="mt-4 block">
            <span className="mb-1.5 block px-1 text-[15px] text-t2">To a Solana address</span>
            <input
              value={to}
              onChange={(e) => {
                setTo(e.target.value.trim());
                tx.setError(null);
              }}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Paste the address"
              aria-invalid={!!to && !good}
              className="h-13 w-full rounded-2xl bg-s2 px-4 font-mono text-[16px] outline-none placeholder:font-sans placeholder:text-t2 focus-visible:outline-2 focus-visible:outline-t1"
            />
          </label>
          {to && !good && <Problem>That isn&apos;t a Solana address.</Problem>}
          {tx.error && <Problem>{tx.error}</Problem>}
          <Button
            type="submit"
            variant="primary"
            wide
            className="mt-5 rounded-full"
            disabled={!good || !amount.usd || amount.over}
          >
            {good && amount.usd ? `Send ${money(amount.usd)} to ${shortAddress(to)}` : "Send"}
          </Button>
          <p className="mt-3 text-center text-[13px] text-t2">
            Check the address. A transfer can&apos;t be undone. ybrand pays the network fee.
          </p>
        </form>
      )}
    </TitledModal>
  );
}

type Option = { value: string; label: string; note: string; logo: string | null };

/** The chosen asset; tapping it opens the list. */
function Picked({ label, option, onClick }: { label: string; option: Option; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} ${option.label}, change`}
      className="flex h-16 w-full items-center gap-3 rounded-2xl bg-s2 px-4 text-left transition active:scale-[.98]"
    >
      <span className="w-11 text-t2">{label}</span>
      <CompanyLogo src={option.logo} name={option.label} size={36} />
      <span className="flex-1 truncate text-[17px] font-semibold">{option.label}</span>
      <span className="grid text-t2">
        <Icon name="chev-down" size={16} />
      </span>
    </button>
  );
}

/** Every asset that can be chosen, with its logo. Takes the sheet over until one is tapped. */
function AssetList(p: { options: Option[]; value: string; onPick: (v: string) => void; onBack: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
    >
      <ul className="-mx-3 max-h-[56dvh] overflow-y-auto overscroll-contain">
        {p.options.map((o) => (
          <li key={o.value}>
            <button
              type="button"
              autoFocus={o.value === p.value}
              aria-current={o.value === p.value}
              onClick={() => p.onPick(o.value)}
              className="flex w-full items-center gap-3.5 rounded-[20px] px-3 py-2.5 text-left transition hover:bg-hov active:scale-[.98] aria-[current=true]:bg-s2"
            >
              <CompanyLogo src={o.logo} name={o.label} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-semibold">{o.label}</span>
                <span className="block truncate text-[14px] text-t2 tabular-nums">{o.note}</span>
              </span>
              {o.value === p.value && <Icon name="tick" />}
            </button>
          </li>
        ))}
      </ul>
      <Button wide className="mt-3 rounded-full" onClick={p.onBack}>
        Back
      </Button>
    </motion.div>
  );
}

/** Turns a stock into USDC, or into another company, or USDC into a stock. */
export function Swap({ data, onClose, onAdd }: Props) {
  const tx = useTransaction();
  const [fromId, setFrom] = useState<string | null>(null);
  const [toId, setTo] = useState<string | null>(null);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const logos = useLogos();

  const have: (Option & { brand: string | null; usd: number })[] = data.stocks.map((s) => ({
    value: s.mint,
    label: (s.brand && inCatalog(s.brand)?.name) || s.name,
    brand: s.brand,
    usd: s.usd ?? 0,
    note: `You have ${money(s.usd ?? 0)}`,
    logo: (s.brand && logos[s.brand]) || s.icon,
  }));
  have.push({
    value: USDC,
    label: "USDC",
    brand: null,
    usd: data.usdc,
    note: `You have ${money(data.usdc)}`,
    logo: USDC_LOGO,
  });
  const sources = have.filter((h) => h.usd >= DUST);
  const from = sources.find((h) => h.value === fromId) ?? sources[0];
  const targets: Option[] = CATALOG.filter((c) => c.id !== from?.brand).map((c) => ({
    value: c.id,
    label: c.name,
    note: c.makes,
    logo: logos[c.id] ?? null,
  }));
  if (from?.value !== USDC)
    targets.unshift({ value: USDC, label: "USDC", note: "Digital dollars", logo: USDC_LOGO });
  const to = targets.find((t) => t.value === toId) ?? targets[0]!;
  const amount = useAmount(from?.usd ?? 0);

  return (
    <TitledModal
      title={picking === "from" ? "Swap from" : picking === "to" ? "Swap to" : "Swap"}
      onClose={onClose}
      locked={tx.step.at === "busy"}
    >
      {tx.step.at === "busy" ? (
        <WaitState title={`Swapping to ${to.label}`} hint="This takes a few seconds." />
      ) : tx.step.at === "done" ? (
        // The balances refresh behind this, so it must not name what was swapped from.
        <Done title="Swap complete" signature={tx.step.signature} />
      ) : !from ? (
        <Nothing what="swap" onAdd={onAdd} />
      ) : picking ? (
        <AssetList
          options={picking === "from" ? sources : targets}
          value={picking === "from" ? from.value : to.value}
          onBack={() => setPicking(null)}
          onPick={(v) => {
            if (picking === "to") setTo(v);
            else if (v !== from.value) {
              setFrom(v);
              amount.reset();
            }
            tx.setError(null);
            setPicking(null);
          }}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void tx.run(
              (wallet, token) =>
                api.order({ from: from.value, to: to.value, ...amount.wanted, wallet }, token),
              // From dollars into a stock is saving; from one stock to another is not.
              from.value === USDC ? markSaved : undefined,
            );
          }}
        >
          <AmountField value={amount.text} onChange={amount.type} />
          <Have amount={amount} max={from.usd} of={from.value === USDC ? "USDC" : `in ${from.label}`} />
          <div className="mt-4 grid gap-2">
            <Picked label="From" option={from} onClick={() => setPicking("from")} />
            <Picked label="To" option={to} onClick={() => setPicking("to")} />
          </div>
          {tx.error && <Problem>{tx.error}</Problem>}
          <Button
            type="submit"
            variant="primary"
            wide
            className="mt-5 rounded-full"
            disabled={!amount.usd || amount.over}
          >
            {amount.usd ? `Swap ${money(amount.usd)} to ${to.label}` : "Swap"}
          </Button>
          <p className="mt-3 text-center text-[13px] text-t2">
            What you get can be worth up to 3% less than you swap. ybrand pays the network fee.
          </p>
        </form>
      )}
    </TitledModal>
  );
}
