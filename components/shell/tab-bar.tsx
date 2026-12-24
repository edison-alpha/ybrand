"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons/icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Brands", icon: "bag" },
  { href: "/scan", label: "Scan", icon: "scan" },
  { href: "/yours", label: "Wallet", icon: "wallet" },
];

/** SAMA's floating glass tab bar, with the capsule that slides under the current tab. Hidden where a page has its own bar, and on a computer. */
export function TabBar() {
  const pathname = usePathname();
  if (pathname === "/scan" || pathname === "/welcome" || pathname.startsWith("/brand/")) return null;
  // The shelf hangs under the brands on the home screen.
  const current = pathname === "/shelf" ? "/" : pathname;
  return (
    <nav
      aria-label="Main"
      className="glass-clear fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-1/2 z-30 flex lg:hidden -translate-x-1/2 rounded-full p-1"
    >
      {TABS.map((t) => {
        const active = current === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-label={t.label}
            aria-current={active ? "page" : undefined}
            className={`relative grid h-13 w-19 place-items-center rounded-full transition active:scale-95 ${active ? "text-t1" : "text-t2"}`}
          >
            {active && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-full bg-s2"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative grid">
              <Icon name={t.icon} size={28} />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
