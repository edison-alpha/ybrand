import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import { FocusFrame } from "@/components/shell/focus-frame";
import { Scrollbar } from "@/components/shell/scrollbar";
import { Splash } from "@/components/shell/splash";
import { TabBar } from "@/components/shell/tab-bar";
import { ToastProvider } from "@/components/shell/toast-provider";
import { SessionProvider } from "@/components/wallet/session-provider";
import { TopBar } from "@/components/shell/top-bar";
import { QueryProvider } from "@/provider/query-provider";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "ybrand", type: "website" },
  twitter: { card: "summary_large_image" },
  title: { default: "ybrand: be more than a customer", template: "%s · ybrand" },
  description: "Scan something you use, see the company behind it and own a piece from $1.",
  appleWebApp: { capable: true, title: "ybrand", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0c4899" },
    { media: "(prefers-color-scheme: dark)", color: "#051e40" },
  ],
};

/**
 * Runs before anything is painted, so a dark choice never flashes white. It also starts the splash: whenever the app
 * opens or is reloaded, but not for someone arriving on a brand from a shared link or a search.
 */
const THEME_SCRIPT = `(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let pick = "";
    try { pick = localStorage.getItem("ybrand.theme") || ""; } catch {}
    const on = pick ? pick === "dark" : dark.matches;
    document.documentElement.dataset.theme = on ? "dark" : "light";
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = on ? "#051e40" : "#0c4899"; });
  };
  apply();
  dark.addEventListener("change", apply);
  addEventListener("ybrand-theme", apply);
  const mouse = matchMedia("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (forced-colors: none)");
  const bar = () => document.documentElement.toggleAttribute("data-bar", mouse.matches);
  bar();
  mouse.addEventListener("change", bar);
  const reload = performance.getEntriesByType("navigation")[0]?.type === "reload";
  if (location.pathname !== "/welcome" && (reload || ["/", "/shelf", "/yours"].includes(location.pathname)))
    document.documentElement.dataset.splash = "";
})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={nunito.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <Splash />
        <ToastProvider>
          <QueryProvider>
            <SessionProvider>
              <TopBar />
              {children}
              <TabBar />
              <FocusFrame />
              <Scrollbar />
            </SessionProvider>
          </QueryProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
