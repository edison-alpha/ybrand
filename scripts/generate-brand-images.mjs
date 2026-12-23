// Draws the app icons and the picture shown when ybrand's link is shared, from app/icon.svg and lib/avatars.ts.
// Run after changing either: node scripts/generate-brand-images.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { AVATARS, GRID, pixels } from "../lib/avatars.ts";

const svg = readFileSync("app/icon.svg", "utf8");
const square = svg.replace('rx="15"', "");
const font = readFileSync("assets/inter-bold.woff").toString("base64");
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();

async function shoot(path, width, height, html, transparent = false) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<body style="margin:0">${html}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path, omitBackground: transparent });
}
const sized = (s, px) => s.replace("<svg", `<svg width="${px}" height="${px}" style="display:block"`);

await shoot("public/icon-192.png", 192, 192, sized(svg, 192), true);
await shoot("public/icon-512.png", 512, 512, sized(svg, 512), true);
// Android cuts this one to any shape, so the mark stays inside the middle 80%.
await shoot(
  "public/icon-maskable.png",
  512,
  512,
  `<div style="background:#101218;width:512px;height:512px;display:grid;place-items:center">${sized(square, 420)}</div>`,
);

const avatar = (v, px) =>
  `<svg width="${px}" height="${px}" viewBox="-2 -2 ${GRID + 4} ${GRID + 4}" shape-rendering="crispEdges" style="background:${v.back};border-radius:50%;box-shadow:0 10px 22px rgb(0 0 0/.18)">${pixels(
    v,
  )
    .map((p) => `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="1" fill="${p.fill}"/>`)
    .join("")}</svg>`;
await shoot(
  "app/opengraph-image.png",
  1200,
  630,
  `<style>@font-face{font-family:Inter;src:url(data:font/woff;base64,${font});font-weight:700}</style>
<div style="box-sizing:border-box;width:1200px;height:630px;padding:64px 72px;background:#f2f2f7;color:#101218;font:700 116px/1.04 Inter;letter-spacing:-.035em;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;align-items:center;gap:20px;font-size:52px">${sized(svg, 84)}ybrand</div>
<div>Be more than<br>a customer.</div>
<div style="display:flex;justify-content:space-between">${AVATARS.map((v) => avatar(v, 92)).join("")}</div></div>`,
);
await browser.close();
