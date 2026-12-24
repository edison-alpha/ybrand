// Takes the pictures for the App Store from the welcome slides, without the sign-in below them.
// Start the app first, then run: node scripts/generate-store-screenshots.mjs [folder] [address]
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const [out = "store", url = "http://localhost:3200"] = process.argv.slice(2);
/** Apple's sizes in pixels, and how many pixels one point has. The smaller iPhones get the first set, scaled by Apple. */
const SIZES = [
  { name: "iphone-6.9", width: 1320, height: 2868, scale: 3 },
  { name: "iphone-6.5", width: 1284, height: 2778, scale: 3 },
];
/** The last slide is about signing in, so here it closes with what the app is for. */
const LAST = "Pick a brand you love and own a piece from $1.";

const CSS = `
  /* After the slides come the dots, the sign-in and the line at the foot. Without the dots nothing moves on by itself. */
  nextjs-portal, [role=region] ~ * { display: none !important; }
  /* The hills down to the bottom, where the app has dark grass for the buttons. A little more, because the picture has a red last line. */
  .fixed > img { height: 100.6% !important; mask: none !important; -webkit-mask: none !important; }
  /* Air at the sides, which the app doesn't need. The blue pillow would lie on a price. */
  [role=region] > div > :last-child { scale: 0.9; }
  [role=region] > :last-child > :last-child { scale: 0.86; }
  img[src*="pillow-up"] { display: none !important; }
  [role=region] h1, [role=region] h2 { font-size: 56px !important; max-width: none !important; }
  [role=region] h1 + p, [role=region] h2 + p { font-size: 21px !important; max-width: 380px !important; margin-top: 16px !important; }
  [role=region] > div { padding-top: 40px; padding-bottom: 36px; }
`;

const browser = await chromium
  .launch({ channel: "msedge" })
  .catch(() => chromium.launch({ channel: "chrome" }))
  .catch(() => chromium.launch());

await Promise.all(
  SIZES.map(async ({ name, width, height, scale }) => {
    mkdirSync(`${out}/${name}`, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: width / scale, height: height / scale },
      deviceScaleFactor: scale,
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(`${url}/welcome?show`, { waitUntil: "domcontentloaded" });
    const track = page.getByRole("region", { name: "What ybrand does" });
    await track.waitFor({ timeout: 40_000 });
    await page.addStyleTag({ content: CSS });
    const count = await track.evaluate((el) => el.children.length);
    for (let i = 0; i < count; i++) {
      await track.evaluate((el, i) => el.scrollTo({ left: i * el.clientWidth, behavior: "instant" }), i);
      // Long enough for the last balloon to have landed.
      await page.waitForTimeout(3500);
      if (i === count - 1)
        await track.evaluate((el, text) => {
          el.lastElementChild.querySelector("p").textContent = text;
        }, LAST);
      await page.screenshot({ path: `${out}/${name}/${i + 1}.png` });
    }
    console.log(name, `${count} pictures of ${width} x ${height}`);
  }),
);
await browser.close();
