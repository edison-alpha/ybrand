"use client";

import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { CompanyLogo } from "@/components/brand/company-logo";
import { useLogos } from "@/components/brand/use-logos";
import { Icon, type IconName } from "@/components/icons/icon";
import { AvatarEditor } from "@/components/settings/avatar";
import { useToast } from "@/components/shell/toast-provider";
import { buttonClass } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TitledModal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { GoogleButton } from "@/components/wallet/google-button";
import { useSession } from "@/components/wallet/session-context";
import { Picker, Ruler } from "@/components/welcome/setup";
import { CATALOG } from "@/lib/catalog";
import { leaveApp, SHOW_WELCOME } from "@/lib/welcome";
import { shortAddress } from "@/lib/format";
import {
  BY_HAND,
  DEFAULT_START,
  PICKS,
  START,
  THEME,
  useLocalFlag,
  useLocalText,
} from "@/lib/hooks/use-local-flag";
import { cx } from "@/utils/cx";

export function Settings() {
  const [sheet, setSheet] = useState<"start" | "picks" | null>(null);
  const [start, saveStart] = useLocalText(START);
  const [saved, savePicks] = useLocalText(PICKS);
  const [byHand, setByHand] = useLocalFlag(BY_HAND);
  const logos = useLogos();
  const picks = saved ? saved.split(",") : [];
  const amount = Number(start) || DEFAULT_START;

  return (
    <MotionConfig reducedMotion="user">
      <div className="lg:mt-3 lg:grid lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-12">
        <div className="lg:sticky lg:top-26">
          <div className="mt-2 lg:mt-0">
            <AvatarEditor />
          </div>
          <Account />
          <SignOut className="max-lg:hidden" />
        </div>

        <div className="lg:-mt-7">
          <Group title="Buying">
            <Row
              icon="wallet"
              label="Starting amount"
              detail="Filled in when you buy"
              onClick={() => setSheet("start")}
            >
              <span className="font-semibold tabular-nums">${amount}</span>
            </Row>
            <Row icon="star" label="Your brands" detail="Shown first" onClick={() => setSheet("picks")}>
              {picks.length ? (
                <span className="flex pl-2">
                  {picks.slice(0, 3).map((id) => (
                    <span key={id} className="-ml-2 rounded-full border-2 border-s1">
                      <CompanyLogo
                        src={logos[id] ?? null}
                        name={CATALOG.find((c) => c.id === id)?.name ?? "?"}
                        size={30}
                      />
                    </span>
                  ))}
                </span>
              ) : (
                <span className="text-t2">None</span>
              )}
            </Row>
          </Group>

          <Group title="Camera">
            <Switch
              icon="scan"
              label="Scan by itself"
              detail={
                byHand
                  ? "A photo goes to our AI only when you press the button"
                  : "Holding still sends a photo to our AI"
              }
              on={!byHand}
              onChange={(on) => setByHand(!on)}
            />
          </Group>

          <Group title="Appearance">
            <Themes />
          </Group>

          <h2 className="mt-7 mb-2 px-3 text-[17px] font-semibold">What you own</h2>
          <Card>
            <ul className="grid gap-3.5">
              <Fact icon="info">
                A token on Solana that follows the share price. It has no voting rights.
              </Fact>
              <Fact icon="alert">Prices go up and down. You can lose money.</Fact>
              <Fact icon="shield">Not offered to people in the US and some other countries.</Fact>
            </ul>
            <Link href="/about" className={`${buttonClass({})} mt-5 w-full rounded-full`}>
              How it works
            </Link>
          </Card>

          <SignOut className="lg:hidden" />
        </div>
      </div>

      {sheet === "start" && (
        <TitledModal title="Starting amount" onClose={() => setSheet(null)}>
          <div className="pt-4 pb-2">
            <Ruler value={amount} onChange={(n) => saveStart(String(n))} />
          </div>
        </TitledModal>
      )}
      {sheet === "picks" && (
        <TitledModal title="Your brands" wide onClose={() => setSheet(null)}>
          <Picker
            wide
            brands={CATALOG.map((c) => ({ id: c.id, name: c.name, image: logos[c.id] ?? null }))}
            picks={picks}
            onToggle={(id) =>
              savePicks((picks.includes(id) ? picks.filter((p) => p !== id) : [...picks, id]).join(","))
            }
          />
        </TitledModal>
      )}
    </MotionConfig>
  );
}

function Account() {
  const { ready, address, name } = useSession();
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  if (!ready)
    return (
      <Card className="mt-5" role="status" aria-label="Loading your account">
        <Skeleton className="h-14 w-full" />
      </Card>
    );
  if (!address)
    return (
      <Card className="mt-5">
        <h2 className="text-[20px] font-bold tracking-tight">You&apos;re not signed in</h2>
        <p className="mt-1 mb-4 text-t2">Sign in to buy and to see what you own.</p>
        {error && (
          <p role="alert" className="mb-3 text-neg">
            {error}
          </p>
        )}
        <GoogleButton label="Continue with Google" onError={setError} />
      </Card>
    );
  return (
    <div className="mt-3.5 flex flex-col items-center">
      <h2 className="max-w-full truncate text-[24px] leading-tight font-bold tracking-tight">
        {name ?? "Your account"}
      </h2>
      <button
        type="button"
        aria-label="Copy your address"
        onClick={() =>
          navigator.clipboard.writeText(address).then(
            () => toast.show("Address copied"),
            () => toast.show("Copying didn't work. Open Add in your wallet instead.", { error: true }),
          )
        }
        className="mt-1.5 flex h-11 items-center gap-2 rounded-full px-4 font-mono text-[15px] text-t2 transition hover:bg-hov active:scale-95"
      >
        {shortAddress(address)}
        <Icon name="copy" size={16} />
      </button>
    </div>
  );
}

function SignOut({ className }: { className: string }) {
  const { address, signOut } = useSession();
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!address) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await signOut();
          leaveApp();
          router.replace(SHOW_WELCOME);
        } catch {
          toast.show("Signing out didn't work. Try again.", { error: true });
          setBusy(false);
        }
      }}
      className={cx(
        "glass-flat mt-7 h-13 w-full rounded-full text-base font-semibold text-neg transition active:scale-[.98] disabled:opacity-60",
        className,
      )}
    >
      Sign out
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2 className="mt-7 mb-2 px-3 text-[17px] font-semibold">{title}</h2>
      <Card flush>{children}</Card>
    </>
  );
}

function Label({ icon, label, detail, id }: { icon: IconName; label: string; detail: string; id?: string }) {
  return (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-s2">
        <Icon name={icon} />
      </span>
      <span className="flex-1" id={id}>
        <span className="block text-[17px] font-semibold">{label}</span>
        <span className="block text-[14px] text-t2">{detail}</span>
      </span>
    </>
  );
}

const ROW =
  "flex min-h-16 w-full items-center gap-3.5 rounded-[20px] px-3 py-2.5 text-left transition hover:bg-hov active:scale-[.98]";

function Row(p: { icon: IconName; label: string; detail: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={p.onClick} className={ROW}>
      <Label icon={p.icon} label={p.label} detail={p.detail} />
      {p.children}
      <Icon name="chev-right" className="text-t3" />
    </button>
  );
}

function Switch(p: {
  icon: IconName;
  label: string;
  detail: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={p.on}
      aria-labelledby={id}
      onClick={() => p.onChange(!p.on)}
      className={ROW}
    >
      <Label icon={p.icon} label={p.label} detail={p.detail} id={id} />
      <span
        className={`flex h-8 w-13 shrink-0 items-center rounded-full p-1 transition-colors ${p.on ? "justify-end bg-ac" : "justify-start bg-t3"}`}
      >
        <motion.span
          layout
          className="size-6 rounded-full bg-bg"
          transition={{ type: "spring", stiffness: 520, damping: 30 }}
        />
      </span>
    </button>
  );
}

const LOOKS = [
  { key: "", label: "Automatic", icon: null },
  { key: "light", label: "Light", icon: "sun" },
  { key: "dark", label: "Dark", icon: "moon" },
] as const;

function Themes() {
  const [theme, setTheme] = useLocalText(THEME);
  return (
    <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3">
      {LOOKS.map((l) => {
        const on = theme === l.key;
        return (
          <button
            key={l.label}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              setTheme(l.key);
              // The script in app/layout.tsx listens for this and recolours the page.
              window.dispatchEvent(new Event("ybrand-theme"));
            }}
            className="relative flex h-12 items-center justify-center gap-2 rounded-[20px] text-[15px] font-semibold transition active:scale-95"
          >
            {on && (
              <motion.span
                layoutId="theme-pill"
                className="absolute inset-0 rounded-[20px] bg-s2"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            {l.icon && <Icon name={l.icon} size={18} className="relative" />}
            <span className="relative">{l.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Fact({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <li className="icon-host flex gap-3">
      <Icon name={icon} className="mt-px text-t2" />
      <span>{children}</span>
    </li>
  );
}
