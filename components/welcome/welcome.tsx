"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/shell/logo";
import { useSession } from "@/components/wallet/session-context";
import { Intro } from "@/components/welcome/intro";
import { Setup } from "@/components/welcome/setup";
import type { WelcomeBrand } from "@/components/welcome/slides";
import { enterApp } from "@/lib/welcome";

/** The logo stays at least this long, and at most `SPLASH_MAX` when the sign-in SDK is slow to load. */
const SPLASH_MIN = 900;
const SPLASH_MAX = 2_500;

/**
 * Logo, then login, then (first time only) a short setup. Google sends people back to this same page, so being signed
 * in is what moves it on from the login.
 */
export function Welcome({
  brands,
  returning,
  show,
  next,
}: {
  brands: WelcomeBrand[];
  /** This browser has been through here before: signing in goes straight back to the app. */
  returning: boolean;
  /** Asked for from inside the app: no logo first, and being signed in does not move it on. */
  show: boolean;
  next: "/" | "/yours";
}) {
  const router = useRouter();
  const { ready, address, name } = useSession();
  const [time, setTime] = useState<"early" | "settled" | "late">(show ? "late" : "early");
  const [fromGoogle, setFromGoogle] = useState(false);

  useEffect(() => {
    if (show) return;
    setFromGoogle(window.location.search.includes("privy_oauth"));
    const a = setTimeout(() => setTime("settled"), SPLASH_MIN);
    const b = setTimeout(() => setTime("late"), SPLASH_MAX);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [show]);

  const skipSetup = returning && !show && !!address;
  useEffect(() => {
    if (!skipSetup) return;
    enterApp();
    router.replace(next);
  }, [skipSetup, next, router]);

  const leave = (path: "/" | "/yours") => {
    enterApp();
    router.replace(path);
  };

  // Coming back from Google, the login must not flash up again while the session is still being set up.
  const splash = time === "early" || skipSetup || (!ready && (fromGoogle || time !== "late"));
  const view = splash ? "splash" : address && !show ? "setup" : "login";

  return (
    <MotionConfig reducedMotion="user">
      <main
        className={`welcome mx-auto max-w-120 overflow-x-clip ${view === "login" ? "lg:max-w-[calc(1168px*var(--k))] lg:overflow-x-visible" : ""}`}
      >
        <AnimatePresence mode="wait">
          {view === "splash" ? (
            <motion.div
              key="splash"
              role="status"
              aria-label="Opening ybrand"
              className="grid min-h-dvh place-items-center"
              exit={{ opacity: 0, scale: 1.6 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 1, 1] }}
            >
              <Logo draw className="size-32" />
            </motion.div>
          ) : (
            <motion.div key={view} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {view === "setup" ? (
                <Setup brands={brands} name={name} onDone={leave} />
              ) : (
                <Intro brands={brands} signedIn={!!address} onLeave={leave} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
