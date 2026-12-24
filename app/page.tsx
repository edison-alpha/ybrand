import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { BrandList, type Row } from "@/components/home/brand-list";
import { SettingsLink } from "@/components/settings/avatar";
import { Page } from "@/components/shell/page";
import { api } from "@/lib/api";
import { CATALOG, savedLogo } from "@/lib/catalog";
import { WELCOMED } from "@/lib/welcome";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (!(await cookies()).has(WELCOMED)) redirect("/welcome");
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
    <Page className="max-w-200">
      <BrandList rows={rows}>
        <div className="flex items-start justify-between gap-3">
          <h1 className="px-1 text-[28px] leading-[1.12] font-bold tracking-tight text-balance lg:px-0 lg:text-[52px]">
            Be more than a customer.
          </h1>
          <span className="shrink-0 lg:hidden">
            <SettingsLink />
          </span>
        </div>
        <p className="mt-1.5 px-1 text-[16px] text-balance text-t2 lg:mt-3 lg:px-0 lg:text-[19px]">
          Pick a brand you love and own a piece from $1.
        </p>
      </BrandList>
    </Page>
  );
}
