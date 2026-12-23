"use client";

import { motion } from "motion/react";
import Link from "next/link";

export type MissInfo = { key: number; title: string; detail: string };

/**
 * Nothing to show for a scan. Over the live view it only tells what to do, because the camera keeps looking by itself;
 * `onRetry` is for a photo or a failure, where the person has to choose what happens next.
 */
export function Miss({ info, onRetry }: { info: MissInfo; onRetry?: () => void }) {
  return (
    <motion.section
      role={onRetry ? "alert" : "status"}
      className={`glass-video w-full max-w-110 rounded-[32px] ${onRetry ? "p-5" : "mb-5 p-3.5"}`}
      initial={{ y: 50, opacity: 0, scale: 0.92 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
    >
      <div className={onRetry ? "flex flex-col items-center gap-3 text-center" : "flex items-center gap-3.5"}>
        <Puzzled size={onRetry ? 84 : 60} />
        <div className="flex-1">
          <h2 className={`leading-tight font-bold ${onRetry ? "text-[22px]" : "text-[18px]"}`}>
            {info.title}
          </h2>
          <p className="mt-1">{info.detail}</p>
        </div>
      </div>
      {onRetry && (
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            href="/"
            className="grid h-12 place-items-center rounded-full bg-white/20 font-semibold transition active:scale-[.97]"
          >
            Search by name
          </Link>
          <button
            type="button"
            onClick={onRetry}
            className="h-12 rounded-full bg-white font-semibold text-black transition active:scale-[.97]"
          >
            Try again
          </button>
        </div>
      )}
    </motion.section>
  );
}

/** The scan frame with a face: it looks left, looks right, blinks and gives up. Plays once. */
function Puzzled({ size }: { size: number }) {
  const time = { duration: 1.9, delay: 0.25, ease: "easeInOut" as const };
  return (
    <motion.svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden
      className="shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      animate={{ rotate: [0, -7, -7, 7, 7, 0] }}
      transition={{ ...time, times: [0, 0.14, 0.36, 0.5, 0.72, 0.86] }}
    >
      <path d="M6 21v-3A12 12 0 0 1 18 6h3M43 6h3a12 12 0 0 1 12 12v3M58 43v3a12 12 0 0 1-12 12h-3M21 58h-3A12 12 0 0 1 6 46v-3" />
      <motion.g
        animate={{ x: [0, -6, -6, 6, 6, 0] }}
        transition={{ ...time, times: [0, 0.14, 0.36, 0.5, 0.72, 0.86] }}
      >
        {[24, 40].map((x) => (
          <motion.path
            key={x}
            d={`M${x} 24v5`}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            animate={{ scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 0.3, delay: 2, times: [0, 0.3, 0.6, 1] }}
          />
        ))}
      </motion.g>
      <motion.path
        initial={{ d: "M24 42Q32 46 40 42" }}
        animate={{ d: "M24 44Q32 39 40 44" }}
        transition={{ duration: 0.35, delay: 1.7 }}
      />
    </motion.svg>
  );
}
