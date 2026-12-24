"use client";

import { useEffect, useRef } from "react";

/** Dots across the word. Their size follows from it, so the word looks the same on a phone. */
const ACROSS = 84;
const WORD = "ybrand";
/** How far the light around the mouse reaches. */
const REACH = 150;

type Dot = { x: number; y: number; r: number };

/** Turns the word into dots: the more of the letter lies under a dot, the larger it is, so edges fade out. */
function dotsOf(width: number, height: number, font: string): Dot[] {
  const step = width / ACROSS;
  const near = [-0.4, -0.2, 0, 0.2, 0.4].map((n) => n * step);
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const g = sheet.getContext("2d", { willReadFrequently: true })!;
  g.font = `900 100px ${font}`;
  g.textBaseline = "alphabetic";
  const at100 = g.measureText(WORD);
  const tall = at100.actualBoundingBoxAscent + at100.actualBoundingBoxDescent;
  const k = Math.min((width - step) / at100.width, (height - step) / tall);
  g.font = `900 ${100 * k}px ${font}`;
  g.fillText(WORD, step / 2, step / 2 + at100.actualBoundingBoxAscent * k);
  const pixels = g.getImageData(0, 0, width, height).data;
  const dots: Dot[] = [];
  for (let y = step / 2; y < height; y += step)
    for (let x = step / 2; x < width; x += step) {
      let ink = 0;
      let seen = 0;
      for (const dy of near)
        for (const dx of near) {
          const px = Math.round(x + dx);
          const py = Math.round(y + dy);
          if (px < 0 || py < 0 || px >= width || py >= height) continue;
          seen++;
          ink += pixels[(py * width + px) * 4 + 3]! / 255;
        }
      const share = seen ? ink / seen : 0;
      if (share > 0.06) dots.push({ x, y, r: Math.sqrt(share) * step * 0.44 });
    }
  return dots;
}

/** The name in dots of light, as on a big screen in a stadium. The light follows the mouse. */
export function DotWord({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const card = canvas.closest("footer")!;
    const g = canvas.getContext("2d")!;
    let dots: Dot[] = [];
    let size = { w: 0, h: 0 };
    let light: { x: number; y: number } | null = null;
    let frame = 0;

    const paint = () => {
      frame = 0;
      g.clearRect(0, 0, size.w, size.h);
      const spot = light ?? { x: size.w * 0.42, y: size.h * 0.55 };
      for (const d of dots) {
        const near = Math.max(0, 1 - Math.hypot(d.x - spot.x, d.y - spot.y) / (light ? REACH : size.w * 0.3));
        g.fillStyle = `rgb(${142 + 113 * near} ${168 + 87 * near} 255 / ${0.62 + 0.38 * near})`;
        g.beginPath();
        g.arc(d.x, d.y, d.r, 0, 7);
        g.fill();
      }
    };
    const soon = () => {
      frame ||= requestAnimationFrame(paint);
    };
    const fit = () => {
      const w = Math.round(canvas.clientWidth);
      const h = Math.round(canvas.clientHeight);
      if (!w || !h) return;
      const sharp = Math.min(window.devicePixelRatio || 1, 2);
      size = { w, h };
      canvas.width = w * sharp;
      canvas.height = h * sharp;
      g.setTransform(sharp, 0, 0, sharp, 0, 0);
      dots = dotsOf(w, h, getComputedStyle(canvas).fontFamily);
      paint();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      light = { x: e.clientX - box.left, y: e.clientY - box.top };
      soon();
    };
    const leave = () => {
      light = null;
      soon();
    };

    const watch = new ResizeObserver(fit);
    let gone = false;
    // The letters are measured, so their font has to be there first.
    void document.fonts
      .load(`900 100px ${getComputedStyle(canvas).fontFamily}`, WORD)
      .catch(() => undefined)
      .then(() => !gone && watch.observe(canvas));
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      gone = true;
      watch.disconnect();
      cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, []);
  return <canvas ref={ref} aria-hidden className={className} />;
}
