"use client";

import { motion } from "motion/react";
import { useCallback, useState, type PointerEvent } from "react";
import { clamp } from "@/lib/clamp";

type LineChartProps = {
  data: number[];
  /** CSS color, defaults to the accent. */
  color?: string;
  /** Dashed line at the first value, to show where the range started. */
  baseline?: boolean;
  /** Told which point the pointer is on, and null when it leaves. The caller shows the value. */
  onPick?: (index: number | null) => void;
  /** Accessible name of the chart. */
  label?: string;
};

const PAD_TOP = 10;
const PAD_BOTTOM = 1;

/**
 * Area line chart that fills its parent (give the parent a height) and follows the pointer with a guide and tooltip.
 * Sizing comes from a ResizeObserver so the path is redrawn crisply when the layout changes. The line draws itself
 * in when the data changes.
 */
export function LineChart({
  data,
  color = "var(--ac)",
  baseline,
  onPick,
  label = "Price chart",
}: LineChartProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);

  // Stable ref callback: React re-runs a changing one on every render, which would re-measure in a loop.
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const read = () =>
      setSize((prev) =>
        prev.w === el.clientWidth && prev.h === el.clientHeight
          ? prev
          : { w: el.clientWidth, h: el.clientHeight },
      );
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { w, h } = size;
  const min = Math.min(...data);
  const span = Math.max(...data) - min || 1;
  const x = (i: number) => (i / (data.length - 1)) * w;
  const y = (v: number) => PAD_TOP + (1 - (v - min) / span) * (h - PAD_TOP - PAD_BOTTOM);
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const last = data.length - 1;
  const at = hover ?? last;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const next = Math.round(clamp((e.clientX - rect.left) / w) * last);
    if (next === hover) return;
    setHover(next);
    onPick?.(next);
  };

  return (
    <div
      ref={measure}
      className="absolute inset-0"
      onPointerMove={onMove}
      onPointerLeave={() => {
        setHover(null);
        onPick?.(null);
      }}
    >
      {w > 0 && h > 0 && (
        <>
          <svg role="img" aria-label={label} className="absolute inset-0 size-full overflow-visible">
            {baseline && (
              <line
                x1={0}
                x2={w}
                y1={y(data[0]!)}
                y2={y(data[0]!)}
                stroke="var(--t3)"
                strokeDasharray="3 4"
                opacity={0.6}
              />
            )}
            <path d={`${line}L${x(last)} ${h}L0 ${h}Z`} fill={color} fillOpacity={0.14} />
            <motion.path
              key={line}
              d={line}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
            <line
              x1={x(at)}
              x2={x(at)}
              y1={PAD_TOP}
              y2={h - PAD_BOTTOM}
              stroke="var(--t3)"
              strokeDasharray="3 3"
              opacity={hover === null ? 0 : 1}
            />
            <circle r={4.5} cx={x(at)} cy={y(data[at]!)} fill={color} stroke="var(--s1)" strokeWidth={2} />
          </svg>
        </>
      )}
    </div>
  );
}
