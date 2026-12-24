import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BrandList, type Row } from "@/components/home/brand-list";
import { HomeArt } from "@/components/home/home-art";
import { PhoneHero } from "@/components/home/phone-hero";
import { Page } from "@/components/shell/page";
import { api } from "@/lib/api";
import { CATALOG, savedLogo } from "@/lib/catalog";
import { INSIDE } from "@/lib/welcome";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Every visit starts at the welcome screens; they pass someone who is signed in straight on to here.
  if (!(await cookies()).has(INSIDE)) redirect("/welcome");
  // Without prices the list is still useful, so an outage must not take the page down.
  const live = await api.markets().catch(() => []);
  const rows = CATALOG.map((c): Row => {
    const m = live.find((x) => x.id === c.id);
    return {
      id: c.id,
      name: c.name,
      makes: c.makes,
      color: c.color,
      symbol: m?.symbol ?? "",
      image: m?.image ?? savedLogo(c.id),
      price: m?.price ?? null,
      change: m?.change ?? null,
    };
  });
  return (
    <Page
      footer
      hero={
        <>
          <PhoneHero />
          <div className="relative min-h-56 max-lg:hidden">
            <h1 className="max-w-120 pt-5 text-[54px] leading-[1.02] font-extrabold tracking-[-0.045em] text-balance">
              Be more than a customer
            </h1>
            <p className="mt-3 text-[18px] leading-snug font-medium">
              Pick a brand you love and own a piece from $1.
            </p>
            <HomeArt />
          </div>
        </>
      }
    >
      <BrandList rows={rows} />
    </Page>
  );
}
