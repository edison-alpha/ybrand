import type { CSSProperties, ReactNode } from "react";
import { BackLink } from "@/components/shell/back-link";
import { Footer } from "@/components/shell/footer";
import { art } from "@/lib/welcome-art";

/** The hills are a picture, so what stands on them is white whatever the theme. */
export const ON_SKY = {
  "--t1": "#ffffff",
  "--t2": "rgb(255 255 255 / 0.9)",
  "--ac": "#ffffff",
  "--acInk": "#101218",
  "--pos": "#ffffff",
  "--neg": "#ffffff",
  "--s2": "rgb(255 255 255 / 0.2)",
  "--chip": "rgb(10 18 34 / 0.6)",
  "--chip-blur": "blur(12px) saturate(160%)",
  "--up": "#8df2bd",
  "--down": "#ffc2c4",
} as CSSProperties;

/** The one width of the app. The top bar has the same. */
export const WIDTH = "mx-auto max-w-200 px-4 lg:max-w-292 lg:px-8";

/**
 * The frame of a page: the hills of the welcome screens at the top with `hero` on them, and the content on a sheet that
 * lies over their foot. On a computer the hills run on behind the top bar, and are as high on every page, so nothing jumps between pages.
 */
export function Page({ hero, footer, children }: { hero: ReactNode; footer?: boolean; children: ReactNode }) {
  return (
    <main>
      <Hills>
        <div className={WIDTH}>{hero}</div>
      </Hills>
      <Sheet footer={footer}>{children}</Sheet>
    </main>
  );
}

export function Hills({ children }: { children: ReactNode }) {
  return (
    <header
      style={ON_SKY}
      className="relative isolate overflow-hidden bg-[#2f6fc0] pt-[max(20px,env(safe-area-inset-top))] pb-22 text-t1 lg:-mt-17 lg:flex lg:h-107 lg:flex-col lg:justify-center lg:pt-27 lg:pb-24"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art("hills")}
        alt=""
        fetchPriority="high"
        className="dusk absolute inset-0 -z-10 size-full object-cover object-[28%_100%]"
      />
      <div className="text-shadow-[0_2px_14px_rgb(8_40_100/.45)] [--number-shadow:drop-shadow(0_2px_7px_rgb(8_40_100/.4))]">
        {children}
      </div>
    </header>
  );
}

/** `footer` is for pages anyone may read. Personal ones, such as the wallet and the settings, end with their content. */
export function Sheet({ footer, children }: { footer?: boolean; children: ReactNode }) {
  return (
    <div
      className={`relative -mt-10 rounded-t-[40px] bg-bg pt-5 pb-32 lg:-mt-12 lg:rounded-t-[48px] lg:pt-8 ${footer ? "lg:pb-8" : "lg:pb-20"}`}
    >
      <div className={WIDTH}>
        {children}
        {footer && <Footer />}
      </div>
    </div>
  );
}

/** Title of a page below the home screen. The back button goes away on a computer, where the top bar is always there. */
export function PageTitle({ children, text }: { children: ReactNode; text?: string }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <BackLink className="bg-s2 lg:hidden" />
        <h1 className="text-[34px] leading-none font-extrabold tracking-[-0.045em] lg:text-[60px]">
          {children}
        </h1>
      </div>
      {text && (
        <p className="mt-3 max-w-160 text-[17px] leading-snug font-medium text-balance lg:text-[20px]">
          {text}
        </p>
      )}
    </>
  );
}
