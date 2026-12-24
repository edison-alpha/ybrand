"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons/icon";
import { SettingsLink } from "@/components/settings/avatar";
import { Logo } from "@/components/shell/logo";

const LINKS = [
  { href: "/", label: "Brands" },
  { href: "/shelf", label: "My shelf" },
  { href: "/yours", label: "Wallet" },
];

/** Navigation on a computer. Phones and tablets have the tab bar, which is closer to the thumb. */
export function TopBar() {
  const pathname = usePathname();
  if (pathname === "/scan" || pathname === "/welcome") return null;
  const current = pathname.startsWith("/brand/") ? "/" : pathname;
  return (
    <header className="glass-clear sticky top-0 z-30 hidden lg:block">
      <div className="mx-auto flex h-17 max-w-292 items-center gap-8 px-8">
        <Link href="/" className="flex items-center gap-2 rounded-full text-[21px] font-bold tracking-tight">
          <Logo className="size-8" /> ybrand
        </Link>
        <nav aria-label="Main" className="flex flex-1 gap-1">
          {LINKS.map((l) => {
            const active = current === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative grid h-11 place-items-center rounded-full px-4.5 text-[16px] font-semibold transition hover:text-t1 ${active ? "text-t1" : "text-t2"}`}
              >
                {active && (
                  <motion.span
                    layoutId="top-pill"
                    className="absolute inset-0 rounded-full bg-s2"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{l.label}</span>
              </Link>
            );
          })}
        </nav>
        <Link
          href="/scan"
          className="flex h-11 items-center gap-2 rounded-full bg-ac px-5 text-[16px] font-semibold text-acink transition hover:opacity-88 active:scale-[.97]"
        >
          <Icon name="scan" /> Scan
        </Link>
        <SettingsLink />
      </div>
    </header>
  );
}
