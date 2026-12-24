"use client";

import { Icon } from "@/components/icons/icon";
import { openSearch } from "@/lib/search";

/** Opens the search field at the bottom of the phone, within reach of the thumb. */
export function SearchButton() {
  return (
    <button
      type="button"
      aria-label="Search a product or company"
      onClick={openSearch}
      className="grid size-11.5 shrink-0 place-items-center rounded-full bg-white/20 text-white backdrop-blur-md transition active:scale-90"
    >
      <Icon name="search" />
    </button>
  );
}
