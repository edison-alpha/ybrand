import Link from "next/link";
import { DotWord } from "@/components/shell/dot-word";

const LINKS = [
  { href: "/", label: "Brands" },
  { href: "/scan", label: "Scan" },
  { href: "/shelf", label: "My shelf" },
  { href: "/yours", label: "Wallet" },
  { href: "/about", label: "How it works" },
  { href: "/settings", label: "Settings" },
];

/** The foot of every page: a night sky with the name in lights. Dark in both themes. */
export function Footer() {
  return (
    <footer className="foot relative mt-14 overflow-hidden rounded-[36px] text-white lg:mt-24 lg:rounded-[44px]">
      <div className="relative grid gap-9 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-14 lg:p-10">
        <DotWord className="aspect-[3.5] w-full self-end max-lg:order-2" />
        <div className="flex flex-col justify-between gap-7 lg:gap-14">
          <nav aria-label="Footer" className="-my-2 flex flex-wrap gap-x-5">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="grid h-11 place-items-center text-[16px] font-semibold text-white/85 transition hover:text-white"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div>
            <div className="flex gap-6 text-[15px] font-semibold text-white/85">
              <Link href="/terms" className="grid h-11 place-items-center transition hover:text-white">
                Terms
              </Link>
              <Link href="/privacy" className="grid h-11 place-items-center transition hover:text-white">
                Privacy
              </Link>
            </div>
            <p className="text-[14px] leading-relaxed text-white/70">
              © 2026 ybrand. You buy tokens that follow a share price, made by outside issuers. Prices can
              fall and nothing here is advice. Not offered in the US and some other countries. ybrand
              isn&apos;t affiliated with the companies shown.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
