import type { HTMLAttributes } from "react";
import { cx } from "@/utils/cx";

/** Sheet of glass that holds a block of content. `flush` trims the padding for lists that bring their own. */
export function Card({ flush, className, ...rest }: HTMLAttributes<HTMLElement> & { flush?: boolean }) {
  return <section className={cx("glass rounded-[28px]", flush ? "px-2 py-2" : "p-5", className)} {...rest} />;
}
