"use client";

import { motion } from "motion/react";

/** A headline that comes into focus word by word. Screen readers get it as one sentence. */
export function Words({ text, play = true }: { text: string; play?: boolean }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, i) => (
          <span key={i}>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: "0.35em", filter: "blur(10px)" }}
              animate={play ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined}
              transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1], delay: 0.1 + i * 0.07 }}
            >
              {word}
            </motion.span>{" "}
          </span>
        ))}
      </span>
    </>
  );
}
