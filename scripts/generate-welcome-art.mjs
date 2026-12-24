// Draws the balloons, coins and the can of the welcome slides as see-through pictures in public/welcome, and shrinks the
// sky behind them. Run: node scripts/generate-welcome-art.mjs [sky.png] [names of pictures, with commas]
// It renders in a hidden Edge or Chrome window with three.js from a CDN, so the app itself ships no 3D code.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { CATALOG, savedLogo } from "../lib/catalog.ts";

const OUT = new URL("../public/welcome/", import.meta.url);
const [sky, only] = process.argv.slice(2);

const coins = await Promise.all(
  CATALOG.map(async (c) => {
    const { id } = c;
    const url = savedLogo(id);
    if (!url) throw new Error(`No logo for ${id}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${id}: ${res.status}`);
    const type = res.headers.get("content-type") ?? "image/png";
    return {
      name: `coin-${id}`,
      color: c.color,
      logo: `data:${type};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`,
    };
  }),
);

// ybrand's own coin: the sign of app/icon.svg, made smaller because the coins zoom in on their picture.
coins.push({
  name: "coin-ybrand",
  color: "#1434cb",
  logo: `data:image/svg+xml,${encodeURIComponent(
    readFileSync("app/icon.svg", "utf8")
      .replace("<svg", '<svg width="1024" height="1024"')
      .replace(/<rect[^>]*>/, "")
      .replace("translate(6.200 6.200) scale(.78)", "translate(14.4 14.1) scale(.53)"),
  )}`,
});

/** Runs in the page. */
async function studio({ coins, only }) {
  const T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
  const SIZE = 720;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE * 2, SIZE * 2);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  // The room the shiny things reflect: blue above, grass below, and two big soft lamps.
  const room = new T.Scene();
  const wall = (color, power, [w, h], [x, y, z]) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new T.Color("#a9c8ee");
  wall("#4f8fe0", 0.9, [40, 40], [0, 12, 0]);
  wall("#5d8f38", 0.55, [40, 40], [0, -12, 0]);
  wall("#ffffff", 9, [6, 5], [-7, 7, 7]);
  wall("#ffffff", 4, [2.5, 9], [9, 2, 5]);
  wall("#ffffff", 2.5, [8, 2], [0, 9, -5]);
  const env = new T.PMREMGenerator(renderer).fromScene(room, 0.02).texture;

  const paint = (w, h, draw) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d", { willReadFrequently: true });
    draw(g, w, h);
    return c;
  };
  const texture = (canvas) => {
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const random = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const PATTERN = {
    /** White with blue pixels gathering in one corner, like the app's pixel avatars. */
    pixels: (g, n) => {
      g.fillStyle = "#fbfcff";
      g.fillRect(0, 0, n, n);
      const r = random(77);
      const s = n / 26;
      for (let y = 0; y < 26; y++)
        for (let x = 0; x < 26; x++) {
          if (r() > 0.08 + 0.5 * Math.max(0, 1 - Math.hypot(x - 5, y - 20) / 13)) continue;
          g.fillStyle = r() > 0.35 ? "#1434cb" : "#8398f2";
          g.fillRect(x * s, y * s, s + 1, s + 1);
        }
    },
    dots: (g, n) => {
      g.fillStyle = "#ffd21f";
      g.fillRect(0, 0, n, n);
      g.fillStyle = "#ffffff";
      for (let y = 0; y < 9; y++)
        for (let x = 0; x < 9; x++) {
          g.beginPath();
          g.arc(((x + (y % 2) / 2 + 0.2) * n) / 8, ((y + 0.4) * n) / 8, n / 34, 0, 7);
          g.fill();
        }
    },
  };

  /**
   * Blows up a flat drawing like a foil balloon. The height comes from pressing evenly on a skin that is held at the
   * outline, which is what a real balloon does, and the seam gets small creases.
   */
  function balloon(draw, look) {
    const N = 640;
    let level = null;
    for (const n of [40, 80, 160, 320, N]) {
      const data = paint(n, n, (g) => {
        g.scale(n, n);
        g.fillStyle = g.strokeStyle = "#000";
        g.lineCap = g.lineJoin = "round";
        draw(g);
      })
        .getContext("2d")
        .getImageData(0, 0, n, n).data;
      const inside = new Uint8Array(n * n);
      for (let i = 0; i < n * n; i++) inside[i] = data[i * 4 + 3] > 127 ? 1 : 0;
      let h = new Float32Array(n * n);
      if (level)
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++)
            h[y * n + x] = level.h[(y >> 1) * level.n + (x >> 1)] * inside[y * n + x];
      const force = 1 / (n * n);
      for (let k = 0; k < (n < 100 ? 900 : 220); k++)
        for (let y = 1; y < n - 1; y++)
          for (let x = 1; x < n - 1; x++) {
            const i = y * n + x;
            if (inside[i]) h[i] += 1.5 * ((h[i - 1] + h[i + 1] + h[i - n] + h[i + n] + force) / 4 - h[i]);
          }
      level = { n, h, inside };
    }
    const { h, inside } = level;
    const fat = look.fat ?? 1.5;
    const top = h.reduce((a, b) => Math.max(a, b), 0);
    const soft = new Float32Array(h);
    // Creases run away from the seam and fade towards the middle.
    const wave = (x, y) =>
      Math.sin(x * 61 + Math.sin(y * 23) * 2.2) * Math.sin(y * 57 + Math.sin(x * 19) * 2.4) +
      0.6 * Math.sin((x + y) * 97 + Math.sin(x * 31) * 1.7);
    const crease = look.crease ?? 0.1;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * N + x;
        if (inside[i]) soft[i] *= 1 + crease * wave(x / N, y / N) * Math.exp((-7 * h[i]) / top);
      }
    const at = new Int32Array(N * N).fill(-1);
    const pos = [];
    const nor = [];
    const uv = [];
    const index = [];
    for (const side of [1, -1]) {
      const base = pos.length / 3;
      let count = 0;
      at.fill(-1);
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const i = y * N + x;
          if (!inside[i]) continue;
          at[i] = base + count++;
          const z = fat * Math.sqrt(Math.max(0, soft[i]));
          const dx = ((soft[i + 1] - soft[i - 1]) * N) / 2;
          const dy = ((soft[i + N] - soft[i - N]) * N) / 2;
          const v = new T.Vector3(-fat * fat * dx, fat * fat * dy, 2 * z * side + 1e-5 * side).normalize();
          pos.push(x / N - 0.5, 0.5 - y / N, z * side);
          nor.push(v.x, v.y, v.z);
          uv.push(x / N, 1 - y / N);
        }
      for (let y = 1; y < N - 2; y++)
        for (let x = 1; x < N - 2; x++) {
          const [a, b, c, d] = [y * N + x, y * N + x + 1, (y + 1) * N + x, (y + 1) * N + x + 1].map(
            (i) => at[i],
          );
          if (a < 0 || b < 0 || c < 0 || d < 0) continue;
          if (side > 0) index.push(a, c, b, b, c, d);
          else index.push(a, b, c, b, d, c);
        }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    const art = look.paint ?? (look.pattern && PATTERN[look.pattern]);
    const map = art ? texture(paint(1024, 1024, art)) : null;
    return new T.Mesh(
      geo,
      new T.MeshPhysicalMaterial({
        color: map ? "#ffffff" : look.color,
        map,
        metalness: look.metal ?? 0,
        roughness: look.rough ?? 0.3,
        clearcoat: look.metal ? 0 : 1,
        clearcoatRoughness: 0.12,
        side: T.DoubleSide,
      }),
    );
  }

  const letter =
    (text, size = 0.98) =>
    (g) => {
      g.font = `900 ${size}px "Arial Black", Inter, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "alphabetic";
      const m = g.measureText(text);
      const y = 0.5 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      const x = 0.5 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
      g.lineWidth = 0.05;
      g.fillText(text, x, y);
      g.strokeText(text, x, y);
    };
  /** A pillow with a white sign printed on it. */
  const pillow = (color, sign) => ({
    draw: (g) => {
      g.beginPath();
      g.roundRect(0.09, 0.09, 0.82, 0.82, 0.2);
      g.fill();
    },
    look: {
      crease: 0.16,
      paint: (g, n) => {
        g.fillStyle = color;
        g.fillRect(0, 0, n, n);
        g.scale(n, n);
        g.strokeStyle = g.fillStyle = "#fff";
        g.lineWidth = 0.1;
        g.lineCap = g.lineJoin = "round";
        sign(g);
      },
    },
  });
  const line = (g, ...points) => {
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const heart = (g, k = 1) => {
    g.save();
    g.translate(0.5, 0.52);
    g.scale(k, k);
    g.beginPath();
    g.moveTo(0, 0.34);
    g.bezierCurveTo(-0.62, -0.06, -0.36, -0.46, 0, -0.2);
    g.bezierCurveTo(0.36, -0.46, 0.62, -0.06, 0, 0.34);
    g.fill();
    g.restore();
  };
  /** Drawn by hand: a typeface's own sign is so heavy that its openings close when it is blown up. */
  const dollar = (g) => {
    g.lineWidth = 0.17;
    g.beginPath();
    g.moveTo(0.76, 0.33);
    g.bezierCurveTo(0.7, 0.12, 0.25, 0.12, 0.25, 0.33);
    g.bezierCurveTo(0.25, 0.53, 0.76, 0.46, 0.76, 0.68);
    g.bezierCurveTo(0.76, 0.89, 0.3, 0.89, 0.23, 0.68);
    g.stroke();
    g.lineWidth = 0.13;
    line(g, [0.5, 0.09], [0.5, 0.16]);
    line(g, [0.5, 0.86], [0.5, 0.92]);
  };
  const mark = (g) => {
    g.scale(1 / 64, 1 / 64);
    g.lineWidth = 13.5;
    const bowl = new Path2D("M20 12C11 19 14 33 27 33C36 33 42 27 46 18");
    const stem = new Path2D("M50 13C51 25 49 36 43 45C38 52 31 55 23 53");
    g.stroke(bowl);
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = 18;
    g.stroke(stem);
    g.globalCompositeOperation = "source-over";
    g.lineWidth = 13.5;
    g.stroke(stem);
  };

  /** Solana's own sign, in its own colours. */
  const solana = {
    draw: (g) => {
      g.translate(0.03, 0.5 - (0.94 * 311.7) / 397.7 / 2);
      g.scale(0.94 / 397.7, 0.94 / 397.7);
      for (const bar of [
        "M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z",
        "M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z",
        "M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z",
      ])
        g.fill(new Path2D(bar));
    },
    look: {
      rough: 0.2,
      fat: 1.7,
      crease: 0.05,
      paint: (g, n) => {
        const fade = g.createLinearGradient(n * 0.85, n * 0.1, n * 0.32, n * 0.95);
        fade.addColorStop(0, "#00ffa3");
        fade.addColorStop(1, "#dc1fff");
        g.fillStyle = fade;
        g.fillRect(0, 0, n, n);
      },
    },
  };

  const PICTURES = {
    solana: () => [balloon(solana.draw, solana.look), [0.12, -0.32, 0.04]],
    o: () => [balloon(letter("O"), { pattern: "pixels" }), [0.1, 0.32, 0.1]],
    w: () => [balloon(letter("W", 0.76), { color: "#1434cb", rough: 0.2 }), [0.05, -0.12, -0.06]],
    n: () => [balloon(letter("N"), { pattern: "dots" }), [0.05, -0.34, -0.1]],
    dollar: () => [balloon(dollar, { color: "#16c25f", rough: 0.2 }), [0.05, 0.36, 0.12]],
    one: () => [balloon(letter("1"), { color: "#f2f5fa", metal: 1, rough: 0.13 }), [0.05, -0.36, -0.08]],
    /** Also the app icon, so it is plain white: reflections turn to noise when it is small. */
    y: () => [balloon(mark, { color: "#ffffff", rough: 0.24, crease: 0.04 }), [0.08, -0.3, 0.02]],
    heart: () => [balloon((g) => heart(g, 1.12), { color: "#ff2d4f", rough: 0.18 }), [0.05, 0.4, 0.2]],
    burst: () => [
      balloon(
        (g) => {
          g.beginPath();
          for (let i = 0; i < 20; i++) {
            const r = i % 2 ? 0.24 : 0.47;
            const a = (i / 20) * Math.PI * 2;
            g.lineTo(0.5 + r * Math.cos(a), 0.5 + r * Math.sin(a));
          }
          g.fill();
        },
        { color: "#ffffff", rough: 0.25 },
      ),
      [0.1, 0.3, 0.1],
    ],
    "pillow-up": () => {
      const p = pillow("#1434cb", (g) => {
        line(g, [0.5, 0.72], [0.5, 0.3]);
        line(g, [0.32, 0.46], [0.5, 0.28], [0.68, 0.46]);
      });
      return [balloon(p.draw, p.look), [0.1, 0.42, 0.16]];
    },
    "pillow-check": () => {
      const p = pillow("#12b454", (g) => line(g, [0.29, 0.52], [0.44, 0.67], [0.72, 0.36]));
      return [balloon(p.draw, p.look), [0.1, -0.4, -0.14]];
    },
    "pillow-heart": () => {
      const p = pillow("#f3263f", (g) => heart(g, 0.62));
      return [balloon(p.draw, p.look), [0.1, -0.36, 0.14]];
    },
    /** The four corners of the camera frame. */
    corners: () => [
      balloon(
        (g) => {
          g.lineWidth = 0.1;
          for (const [sx, sy] of [
            [1, 1],
            [-1, 1],
            [1, -1],
            [-1, -1],
          ]) {
            g.save();
            g.translate(0.5, 0.5);
            g.scale(sx, sy);
            g.beginPath();
            g.moveTo(-0.44, -0.2);
            g.arcTo(-0.44, -0.44, -0.2, -0.44, 0.15);
            g.lineTo(-0.2, -0.44);
            g.stroke();
            g.restore();
          }
        },
        { color: "#ffffff", rough: 0.2, fat: 2, crease: 0.05 },
      ),
      [0, 0, 0],
    ],
    /** A swimming ring in the shape of a phone. Its opening is 0.36 by 0.8 of the picture before trimming. */
    ring: () => [
      balloon(
        (g) => {
          g.lineWidth = 0.09;
          g.beginPath();
          g.roundRect(0.275, 0.055, 0.45, 0.89, 0.1);
          g.stroke();
        },
        { pattern: "pixels", fat: 2.1, crease: 0.12 },
      ),
      [0, 0, 0],
    ],
    can: () => {
      const label = paint(2048, 1024, (g, w, h) => {
        g.fillStyle = "#e61d2b";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#fff";
        g.beginPath();
        g.moveTo(0, h * 0.74);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.76 + 0.06 * Math.sin((x / w) * Math.PI * 6)));
        for (let x = w; x >= 0; x -= 8)
          g.lineTo(x, h * (0.82 + 0.06 * Math.sin((x / w) * Math.PI * 6 + 0.35)));
        g.fill();
        g.save();
        g.beginPath();
        g.arc(w / 2, h * 0.38, h * 0.27, 0, 7);
        g.clip();
        const s = h * 0.78;
        g.drawImage(pics["coin-coca-cola"], w / 2 - s / 2, h * 0.38 - s / 2, s, s);
        g.restore();
      });
      const can = new T.Group();
      const map = texture(label);
      map.wrapS = T.RepeatWrapping;
      map.offset.x = 0.5;
      const body = new T.Mesh(
        new T.CylinderGeometry(0.25, 0.25, 0.68, 128, 1, true),
        new T.MeshPhysicalMaterial({
          map,
          metalness: 0.35,
          roughness: 0.28,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
        }),
      );
      const tin = new T.MeshPhysicalMaterial({
        color: "#e8ecf1",
        metalness: 1,
        roughness: 0.2,
        side: T.DoubleSide,
      });
      const lathe = (points) =>
        new T.Mesh(
          new T.LatheGeometry(
            points.map(([x, y]) => new T.Vector2(x, y)),
            128,
          ),
          tin,
        );
      can.add(
        body,
        lathe([
          [0.25, 0.34],
          [0.247, 0.36],
          [0.215, 0.41],
          [0.215, 0.425],
          [0.205, 0.43],
          [0.198, 0.42],
          [0.195, 0.405],
          [0, 0.405],
        ]),
        lathe([
          [0.25, -0.34],
          [0.247, -0.36],
          [0.2, -0.41],
          [0.18, -0.42],
          [0, -0.4],
        ]),
      );
      const tab = new T.Mesh(new T.TorusGeometry(0.045, 0.012, 16, 48), tin);
      tab.rotation.x = Math.PI / 2;
      tab.scale.set(1, 1.5, 1);
      tab.position.set(0, 0.415, 0.05);
      can.add(tab);
      return [can, [0.32, -0.12, 0.16]];
    },
  };

  const pics = {};
  for (const c of coins) {
    pics[c.name] = new Image();
    pics[c.name].src = c.logo;
    await pics[c.name].decode();
  }
  coins.forEach((c, i) => {
    PICTURES[c.name] = () => {
      const face = texture(
        paint(1024, 1024, (g, n) => {
          g.fillStyle = c.color;
          g.fillRect(0, 0, n, n);
          // The same zoom as CompanyLogo: it pushes the frame drawn into the picture's corners out of sight.
          const s = n * 1.5;
          g.drawImage(pics[c.name], (n - s) / 2, (n - s) / 2, s, s);
        }),
      );
      const shiny = { metalness: 0.45, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 };
      const edge = new T.MeshPhysicalMaterial({
        ...shiny,
        color: new T.Color(c.color).lerp(new T.Color("#fff"), 0.12),
      });
      const front = new T.MeshPhysicalMaterial({ ...shiny, metalness: 0.1, map: face });
      const coin = new T.Group();
      const profile = [
        [0.36, -0.075],
        [0.4, -0.075],
        [0.435, -0.06],
        [0.45, -0.03],
        [0.45, 0.03],
        [0.435, 0.06],
        [0.4, 0.075],
        [0.375, 0.07],
        [0.36, 0.05],
      ].map(([x, y]) => new T.Vector2(x, y));
      const rim = new T.Mesh(new T.LatheGeometry(new T.SplineCurve(profile).getPoints(60), 160), edge);
      rim.rotation.x = Math.PI / 2;
      edge.side = T.DoubleSide;
      const disc = new T.Mesh(new T.CircleGeometry(0.372, 128), front);
      disc.position.z = 0.052;
      coin.add(rim, disc);
      const side = i % 2 ? 1 : -1;
      return [coin, [0.16 * (i % 3 ? 1 : -1), 0.46 * side, 0.12 * side]];
    };
  });

  const camera = new T.PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.z = 2.95;
  const result = {};
  for (const [name, make] of Object.entries(PICTURES)) {
    if (only && !only.split(",").includes(name)) continue;
    const [thing, turn] = make();
    thing.rotation.set(...turn);
    const scene = new T.Scene();
    scene.environment = env;
    const sun = new T.DirectionalLight("#fff6e6", 1.5);
    sun.position.set(-2, 3, 4);
    scene.add(thing, sun);
    renderer.setClearColor(0, 0);
    renderer.render(scene, camera);
    const small = paint(SIZE, SIZE, (g) => {
      g.imageSmoothingQuality = "high";
      g.drawImage(renderer.domElement, 0, 0, SIZE, SIZE);
    });
    const { data } = small.getContext("2d").getImageData(0, 0, SIZE, SIZE);
    let [x0, y0, x1, y1] = [SIZE, SIZE, 0, 0];
    for (let y = 0; y < SIZE; y++)
      for (let x = 0; x < SIZE; x++)
        if (data[(y * SIZE + x) * 4 + 3] > 8)
          [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
    // Coins are shown small, letters and the ring large.
    const k = name.startsWith("coin") ? 0.6 : 0.85;
    result[name] = paint(Math.round(w * k), Math.round(h * k), (g, W, H) => {
      g.imageSmoothingQuality = "high";
      g.drawImage(small, x0, y0, w, h, 0, 0, W, H);
    }).toDataURL("image/webp", 0.88);
  }
  return result;
}

const browser = await chromium
  .launch({ channel: "msedge" })
  .catch(() => chromium.launch({ channel: "chrome" }))
  .catch(() => chromium.launch());
const page = await browser.newPage();
page.on("console", (m) => m.type() === "error" && console.log(m.text()));
mkdirSync(OUT, { recursive: true });
const save = (name, url) => {
  const bytes = Buffer.from(url.split(",")[1], "base64");
  writeFileSync(new URL(`${name}.webp`, OUT), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} kB`);
};
for (const [name, url] of Object.entries(await page.evaluate(studio, { coins, only }))) save(name, url);
if (sky && sky !== "-") {
  const picture = `data:image/png;base64,${readFileSync(sky).toString("base64")}`;
  // The same hills for a wide, low header: the sky is pressed together, the grass keeps its shape, and one cloud stays, on the
  // right where no text is.
  save(
    "hills",
    await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const [W, H] = [2200, 700];
      const layer = () => Object.assign(document.createElement("canvas"), { width: W, height: H });
      const c = layer();
      const g = c.getContext("2d");
      g.drawImage(img, 640, 0, 220, 430, 0, 0, W, H * 0.86);
      const k = W / img.width;
      const grass = layer();
      const s = grass.getContext("2d");
      s.drawImage(img, 0, H - 960 * k, W, img.height * k);
      s.globalCompositeOperation = "destination-in";
      const fade = s.createLinearGradient(0, H - (960 - 610) * k, 0, H - (960 - 735) * k);
      fade.addColorStop(0, "transparent");
      fade.addColorStop(1, "#000");
      s.fillStyle = fade;
      s.fillRect(0, 0, W, H);
      g.drawImage(grass, 0, 0);
      // The cloud is cut out by its red: the blue around it has little.
      const cloud = Object.assign(document.createElement("canvas"), { width: 265, height: 160 });
      const q = cloud.getContext("2d");
      q.drawImage(img, -1240, -395);
      const px = q.getImageData(0, 0, 265, 160);
      for (let i = 0; i < px.data.length; i += 4)
        px.data[i + 3] = 255 * Math.min(1, Math.max(0, (px.data[i] - 105) / 70));
      q.putImageData(px, 0, 0);
      g.drawImage(cloud, W - 380, 175, 380, 229);
      return c.toDataURL("image/webp", 0.86);
    }, picture),
  );
  save(
    "sky",
    await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d").drawImage(img, 0, 0);
      return c.toDataURL("image/webp", 0.86);
    }, picture),
  );
}
await browser.close();
