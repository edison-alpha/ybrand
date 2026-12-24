import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { api } from "@/lib/api";
import { inkOn } from "@/lib/brand-colors";
import { inCatalog, savedLogo } from "@/lib/catalog";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Own a piece of this company on ybrand";

/** The picture that shows when a company's link is shared: its colour, its logo and one line. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const known = inCatalog(id);
  const listed = known ? null : await api.brand(id).catch(() => null);
  const name = known?.name ?? listed?.name ?? null;
  const src = savedLogo(id) ?? listed?.image;
  const [font, icon, logo] = await Promise.all([
    readFile(join(process.cwd(), "assets/nunito-bold.woff")),
    readFile(join(process.cwd(), "public/icon-192.png")),
    // The line works without the logo, so an outage must not leave a broken preview.
    src
      ? picture(src).catch((e: unknown) => {
          console.error("[preview]", e);
          return null;
        })
      : null,
  ]);
  const back = known?.color ?? "#1434cb";
  const ink = `rgb(${inkOn(back).ink.split(" ").join(",")})`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: back,
        color: ink,
        fontFamily: "Nunito",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {logo ? (
          <div
            style={{
              display: "flex",
              width: 190,
              height: 190,
              borderRadius: 95,
              overflow: "hidden",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 14px 34px rgba(0,0,0,.3)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" width={270} height={270} />
          </div>
        ) : null}
        <div
          style={{ display: "flex", alignItems: "center", gap: 22, fontSize: 56, letterSpacing: "-0.04em" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${icon.toString("base64")}`} alt="" width={96} height={96} />
          ybrand
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: name && name.length > 18 ? 84 : 108, lineHeight: 1.05 }}>
          {name ? `Own a piece of ${name}` : "Be more than a customer"}
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 44 }}>From $1</div>
      </div>
    </div>,
    { ...size, fonts: [{ name: "Nunito", data: font, weight: 700 }] },
  );
}

/** Kept for a week: link previews are fetched in bursts. */
async function picture(src: string): Promise<string> {
  const res = await fetch(src, { next: { revalidate: 7 * 24 * 3600 }, signal: AbortSignal.timeout(5_000) });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/^image\/(png|jpeg)/.test(type))
    throw new Error(`Logo answered HTTP ${res.status} ${type}`);
  return `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
}
