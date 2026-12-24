import type { ReactNode } from "react";
import { BackLink } from "@/components/shell/back-link";
import { cx } from "@/utils/cx";

/** The frame of a page: one column on phones and tablets, and the full width under the top bar on a computer. */
export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <main
      className={cx(
        "mx-auto px-4 pt-[max(20px,env(safe-area-inset-top))] pb-32 lg:max-w-292 lg:px-8 lg:pt-10 lg:pb-20",
        className ?? "max-w-160",
      )}
    >
      {children}
    </main>
  );
}

/** Title of a page below the home screen. The back button goes away on a computer, where the top bar is always there. */
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <BackLink className="glass-flat lg:hidden" />
      <h1 className="text-[30px] leading-tight font-bold tracking-tight lg:text-[40px]">{children}</h1>
    </div>
  );
}
