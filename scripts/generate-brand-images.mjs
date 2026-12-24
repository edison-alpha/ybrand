// Draws the app icons and the picture shown when ybrand's link is shared, from the balloons in public/welcome.
// Run after changing those: node scripts/generate-brand-images.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const data = (path, type) => `data:${type};base64,${readFileSync(path).toString("base64")}`;
const art = (name) => data(`public/welcome/${name}.webp`, "image/webp");
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();

async function shoot(path, width, height, html, transparent = false) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<body style="margin:0">${html}`);
  await page.evaluate(() =>
    Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]),
  );
  await page.screenshot({
    path,
    omitBackground: transparent,
    ...(path.endsWith("jpg") && { type: "jpeg", quality: 88 }),
  });
}

/** The white y in front of the hills. `mark` is its share of the width, `round` the corners' share. */
const icon = (px, mark, round = 0) =>
  `<div style="position:relative;overflow:hidden;width:${px}px;height:${px}px;border-radius:${px * round}px;background:linear-gradient(#1434cb,#2f5be0 58%,#7ea8f5)">
<img src="${art("hills")}" style="position:absolute;left:${-px * 0.5}px;bottom:0;height:${px * 0.5}px;-webkit-mask:linear-gradient(transparent 38%,#000 62%)">
<img src="${art("y")}" style="position:absolute;left:50%;top:50%;width:${px * mark}px;transform:translate(-50%,-50%);filter:drop-shadow(0 ${px * 0.03}px ${px * 0.035}px rgb(4 22 70/.55))"></div>`;

await shoot("public/icon-192.png", 192, 192, icon(192, 0.74, 0.235), true);
await shoot("public/icon-512.png", 512, 512, icon(512, 0.74, 0.235), true);
await shoot("app/apple-icon.png", 180, 180, icon(180, 0.74));
// Android cuts this one to any shape, so the mark stays inside the middle 80%.
await shoot("public/icon-maskable.png", 512, 512, icon(512, 0.56));

const thing = (name, x, y, w, turn) =>
  `<img src="${art(name)}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;transform:translate(-50%,-50%) rotate(${turn}deg);filter:drop-shadow(0 14px 18px rgb(8 30 70/.4))">`;
await shoot(
  "app/opengraph-image.jpg",
  1200,
  630,
  `<style>@font-face{font-family:Nunito;src:url(${data("assets/nunito-bold.woff", "font/woff")});font-weight:700}</style>
<div style="position:relative;overflow:hidden;width:1200px;height:630px;background:url(${art("sky")}) 50% 72%/cover;color:#fff;font:700 104px/1.02 Nunito;letter-spacing:-.045em;text-shadow:0 3px 20px rgb(8 40 100/.55)">
<div style="position:absolute;left:68px;top:56px;font-size:50px">ybrand</div>
<div style="position:absolute;left:68px;top:172px">Be more<br>than a<br>customer</div>
<div style="position:absolute;left:68px;top:532px;font-size:35px;letter-spacing:-.03em">Own a piece of the brands you love, from $1</div>
${thing("coin-nike", 668, 118, 108, -8)}${thing("coin-coca-cola", 1128, 104, 96, 10)}${thing("y", 898, 300, 380, -4)}${thing("coin-starbucks", 1112, 470, 108, -8)}${thing("pillow-check", 672, 436, 96, -8)}</div>`,
);
await browser.close();
