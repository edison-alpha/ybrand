import type { Metadata } from "next";
import { cookies } from "next/headers";
import { preload } from "react-dom";
import { Welcome } from "@/components/welcome/welcome";
import { art, FIRST } from "@/lib/welcome-art";
import { api } from "@/lib/api";
import { CATALOG, savedLogo } from "@/lib/catalog";
import { WELCOMED } from "@/lib/welcome";

/** Search engines and first visits land here, so it carries the main title. */
export const metadata: Metadata = {
  title: { absolute: "ybrand: be more than a customer" },
  alternates: { canonical: "/welcome" },
};

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [live, jar, query] = await Promise.all([api.markets().catch(() => []), cookies(), searchParams]);
  const brands = CATALOG.map((c) => {
    const m = live.find((x) => x.id === c.id);
    return {
      id: c.id,
      name: c.name,
      image: m?.image ?? savedLogo(c.id),
      price: m?.price ?? null,
      change: m?.change ?? null,
    };
  });
  // The first slide throws these on screen right after the splash, so fetch them while it is showing.
  for (const name of FIRST) preload(art(name), { as: "image", fetchPriority: "high" });
  return (
    <Welcome
      brands={brands}
      returning={jar.has(WELCOMED)}
      // Google comes back to the address it left from, and then the sign-in has to go on.
      show={"show" in query && !("privy_oauth_code" in query)}
      next={query.next === "/yours" ? "/yours" : "/"}
    />
  );
}
