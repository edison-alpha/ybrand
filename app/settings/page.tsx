import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons/icon";
import { Settings } from "@/components/settings/settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-160 px-4 pt-[max(28px,env(safe-area-inset-top))] pb-32">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          aria-label="Back to brands"
          className="glass-flat grid size-11 shrink-0 place-items-center rounded-full transition active:scale-90"
        >
          <Icon name="chev-left" />
        </Link>
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Settings</h1>
      </div>
      <Settings />
    </main>
  );
}
