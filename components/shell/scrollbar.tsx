"use client";

import { useEffect, useRef, type PointerEvent } from "react";

/** Free space above and below the thumb, and its length: a short pill, a little shorter on long pages. */
const GAP = 6;
const [SHORTEST, LONGEST] = [44, 84];

/**
 * The scrollbar of the page for a mouse: a small balloon that floats over the content, so it takes no width and the
 * hills reach the edge. Keys, wheel and touch scroll as always. The browser's own bar is hidden by `data-bar` on <html>,
 * set in app/layout.tsx.
 */
export function Scrollbar() {
  const thumb = useRef<HTMLDivElement>(null);
  const hold = useRef<{ y: number; top: number } | null>(null);

  useEffect(() => {
    const place = () => {
      const el = thumb.current;
      if (!el) return;
      const { room, size, far } = measure();
      el.parentElement!.hidden = far < 2;
      if (far < 2) return;
      const part = Math.min(1, Math.max(0, scrollY / far));
      el.style.height = `${size}px`;
      el.style.transform = `translateY(${part * (room - size)}px)`;
    };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(document.documentElement);
    watch.observe(document.body);
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    return () => {
      watch.disconnect();
      removeEventListener("scroll", place);
      removeEventListener("resize", place);
    };
  }, []);

  const jump = (top: number) => {
    const { room, size, far } = measure();
    scrollTo({ top: (top / (room - size)) * far, behavior: "instant" });
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const { room, size, far } = measure();
    let top = (scrollY / far) * (room - size);
    // A press beside the thumb brings its middle there first.
    if (!thumb.current!.contains(e.target as Node)) {
      top = Math.min(room - size, Math.max(0, e.clientY - GAP - size / 2));
      jump(top);
    }
    hold.current = { y: e.clientY, top };
  };

  return (
    <div
      aria-hidden
      hidden
      className="scrollbar"
      onPointerDown={down}
      onPointerMove={(e) => {
        if (hold.current) jump(hold.current.top + e.clientY - hold.current.y);
      }}
      onLostPointerCapture={() => {
        hold.current = null;
      }}
    >
      <div ref={thumb} className="scrollbar-thumb" />
    </div>
  );
}

function measure() {
  const total = document.documentElement.scrollHeight;
  const room = innerHeight - GAP * 2;
  return {
    room,
    size: Math.min(LONGEST, Math.max(SHORTEST, (room * innerHeight) / total)),
    far: total - innerHeight,
  };
}
