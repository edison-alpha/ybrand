"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/icons/icon";
import { cx } from "@/utils/cx";

/**
 * Goes back to where the person came from, at the place they had scrolled to. Someone who opened a shared link has
 * nowhere to go back to inside ybrand, so for them it is a link to the brands. `canGoBack` only counts pages of this
 * site; browsers without it always get the link.
 */
export function BackLink({ className }: { className?: string }) {
  const router = useRouter();
  return (
    <Link
      href="/"
      aria-label="Back"
      onClick={(e) => {
        const history = (window as { navigation?: { canGoBack: boolean } }).navigation;
        if (!history?.canGoBack || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        router.back();
      }}
      className={cx(
        "grid size-11 shrink-0 place-items-center rounded-full transition active:scale-90",
        className,
      )}
    >
      <Icon name="chev-left" size={24} />
    </Link>
  );
}
