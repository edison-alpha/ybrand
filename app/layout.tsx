import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { TabBar } from "@/components/shell/tab-bar";
import { ToastProvider } from "@/components/shell/toast-provider";
import { SessionProvider } from "@/components/wallet/session-provider";
import { TopBar } from "@/components/shell/top-bar";
import { QueryProvider } from "@/provider/query-provider";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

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
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

/** Runs before anything is painted, so a dark choice never flashes white. */
const THEME_SCRIPT = `(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    let pick = "";
    try { pick = localStorage.getItem("ybrand.theme") || ""; } catch {}
    const on = pick ? pick === "dark" : dark.matches;
    document.documentElement.dataset.theme = on ? "dark" : "light";
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = on ? "#000000" : "#f2f2f7"; });
  };
  apply();
  dark.addEventListener("change", apply);
  addEventListener("ybrand-theme", apply);
})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <ToastProvider>
          <QueryProvider>
            <SessionProvider>
              <TopBar />
              {children}
              <TabBar />
            </SessionProvider>
          </QueryProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
