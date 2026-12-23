import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

/** One line of a details breakdown: label on the left, figure on the right. */
export function DetailRow({
  label,
  children,
  good,
  icon,
}: {
  label: string;
  children: ReactNode;
  good?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 py-2.5 text-[15px] text-t2">
      <dt className="inline-flex items-center gap-1.5">
        {icon}
        {label}
      </dt>
      <dd className={cx("text-right font-medium tabular-nums", good ? "text-pos" : "text-t1")}>{children}</dd>
    </div>
  );
}
