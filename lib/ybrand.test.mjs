import assert from "node:assert/strict";
import test from "node:test";
import { parseUsd } from "./amount.ts";
import { inkOn } from "./brand-colors.ts";
import { CATALOG } from "./catalog.ts";
import { detail, WATCH_H, WATCH_W, watcher } from "./steady.ts";

test("amounts: $1 is the floor, junk is refused", () => {
  assert.equal(parseUsd("1"), 1);
  assert.equal(parseUsd("5.25"), 5.25);
  for (const bad of ["", "0.99", "10001", "1e3", "-5", "5.255", "abc"])
    assert.equal(parseUsd(bad), null, bad);
});

test("the catalogue has no duplicate companies", () => {
  assert.equal(new Set(CATALOG.map((c) => c.id)).size, CATALOG.length);
});

test("text is readable on every brand colour", () => {
  for (const c of CATALOG) assert.ok(inkOn(c.color).contrast >= 4.5, `${c.id} ${inkOn(c.color).contrast}`);
});

test("the camera takes a picture once per scene, and only when held still on something", () => {
  const size = WATCH_W * WATCH_H;
  const scene = (seed, noise = 0) =>
    Uint8Array.from({ length: size }, (_, i) => ((i * seed) % 200) + (i % 3) * noise);
  const w = watcher();
  const run = (frames) => frames.map((f) => w.see(f).take);
  assert.deepEqual(run([scene(37), scene(37), scene(37)]), [false, false, true]);
  assert.ok(!run(Array(8).fill(scene(37, 1))).some(Boolean), "the same scene is not sent again");
  assert.ok(!run([scene(53), scene(91), scene(53), scene(91), scene(53)]).some(Boolean), "moving");
  assert.ok(run(Array(5).fill(scene(91))).some(Boolean), "a new scene");
  w.forget();
  assert.ok(run(Array(5).fill(scene(91))).some(Boolean), "the same scene after asking again");
  const wall = new Uint8Array(size).fill(120);
  assert.equal(detail(wall), 0);
  assert.ok(!run(Array(8).fill(wall)).some(Boolean), "a blank wall");
});

test("the outline follows a phone that moved while the answer was on its way", async () => {
  const { moved, WATCH_W, WATCH_H } = await import("./steady.ts");
  const view = (dx, dy) =>
    Uint8Array.from({ length: WATCH_W * WATCH_H }, (_, i) => {
      const x = (i % WATCH_W) - dx,
        y = Math.floor(i / WATCH_W) - dy;
      return 128 + 60 * Math.sin(x * 0.31 + y * 0.12) + 50 * Math.cos(y * 0.23 - x * 0.07);
    });
  assert.deepEqual(moved(view(0, 0), view(0, 0)), { x: 0, y: 0 });
  assert.deepEqual(moved(view(0, 0), view(-6, 4)), { x: -6 / WATCH_W, y: 4 / WATCH_H });
  assert.equal(
    moved(
      view(0, 0),
      Uint8Array.from({ length: WATCH_W * WATCH_H }, (_, i) => (i * 7919) % 255),
    ),
    null,
  );
});

test("there are ten avatars, each its own drawing inside the grid, and an account keeps the same one", async () => {
  const { AVATARS, defaultAvatar, GRID, pixels } = await import("./avatars.ts");
  assert.equal(AVATARS.length, 10);
  assert.equal(new Set(AVATARS.map((a) => JSON.stringify(pixels(a)))).size, 10);
  for (const a of AVATARS)
    for (const p of pixels(a)) assert.ok(p.x >= 0 && p.x + p.w <= GRID && p.y < GRID && p.fill, a.id);
  assert.equal(defaultAvatar("abc"), defaultAvatar("abc"));
});

test("the shelf keeps each brand once, newest first, and puts what is owned in front", async () => {
  const { addTo, parseShelf, viewShelf } = await import("./shelf.ts");
  const item = (name, brand = null, more = {}) => ({
    name,
    brand,
    product: null,
    logo: null,
    fact: null,
    ...more,
  });
  let s = addTo([], [item("Red Bull", null, { logo: "a", fact: "x" })]);
  s = addTo(s, [item("Nike", "nike")]);
  s = addTo(s, [item("red bull")]);
  assert.deepEqual(
    s.map((i) => i.name),
    ["red bull", "Nike"],
  );
  assert.equal(s[0].logo, "a", "a new find without a logo keeps the old one");
  assert.equal(addTo(s, [item("Big", null, { logo: "z".repeat(50_000) })])[0].logo, null);
  assert.equal(
    addTo(
      [],
      Array.from({ length: 99 }, (_, i) => item("b" + i)),
    ).length,
    60,
  );
  const stock = (brand, usd) => ({ brand, name: brand, icon: "i", usd });
  const view = viewShelf(s, [stock("nike", 2), stock("nike", 3), stock("apple", 1)]);
  assert.deepEqual(
    view.map((v) => [v.name, v.usd]),
    [
      ["Nike", 5],
      ["apple", 1],
      ["red bull", null],
    ],
  );
  assert.deepEqual(parseShelf("not json"), []);
});
