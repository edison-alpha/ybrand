/**
 * The ten ready-made avatars: the ybrand "y" as a pixel character with its arms up, holding something. Each is a 16 by
 * 16 grid built from the same body, a face and an item, so a new one is a few lines of text.
 */
export const GRID = 16;

const BODY = [
  "................",
  "..###......###..",
  "..###......###..",
  "..###......###..",
  "..###......###..",
  "..###......###..",
  "..############..",
  "..############..",
  "..############..",
  "..############..",
  "...###########..",
  "..........####..",
  "..........###...",
  "...##########...",
  "...########.....",
  "................",
];

/** Four rows drawn over the body from row 6. `k` is the ink, `w` white, `p` the cheeks; a dot leaves the body. */
const FACES = {
  calm: ["............", "..kk....kk..", "..kk....kk..", ".....kk....."],
  happy: ["..kk....kk..", "..kk....kk..", "...k....k...", "....kkkk...."],
  shades: ["............", ".kkkkkkkkkk.", ".kwkk..kwkk.", ".....kk....."],
  wink: ["..kk........", "..kk...kkkk.", "...k....k...", "....kkkk...."],
  wow: [".www....www.", ".wkw....wkw.", ".www.kk.www.", ".....kk....."],
  sleepy: ["............", ".kkkk..kkkk.", "............", ".....kk....."],
  blush: ["..kk....kk..", "..kk....kk..", ".pp......pp.", ".....kk....."],
  glasses: [".wwww..wwww.", ".wkkwwwwkkw.", ".wwww..wwww.", ".....kk....."],
} as const;

/** Four by four pixels floating between the arms, with air around them so the "y" stays readable. */
const ITEMS = {
  coin: [".aa.", "abba", "abba", ".aa."],
  heart: ["a..a", "aaaa", "aaaa", ".aa."],
  crown: ["a..a", "aaaa", "abba", "aaaa"],
  leaf: ["..aa", ".aba", "aba.", "b..."],
  bolt: ["..aa", ".aa.", ".aaa", "..a."],
  cup: ["bbbb", "aaaa", "aaaa", ".aa."],
  note: ["..aa", "..a.", "aaa.", "aaa."],
  star: [".aa.", "aaaa", "aaaa", "a..a"],
  flower: ["a.a.", ".b..", "a.a.", ".b.."],
  rocket: [".aa.", "abba", "aaaa", "b..b"],
} as const;

export type PixelAvatar = {
  id: string;
  name: string;
  back: string;
  body: string;
  face: keyof typeof FACES;
  item: keyof typeof ITEMS;
  a: string;
  b: string;
};

export const AVATARS: PixelAvatar[] = [
  {
    id: "y1",
    name: "Coin",
    back: "#1f6f4a",
    body: "#b9f27c",
    face: "happy",
    item: "coin",
    a: "#ffd23f",
    b: "#c98a00",
  },
  {
    id: "y2",
    name: "Heart",
    back: "#ffc2d4",
    body: "#e5305f",
    face: "blush",
    item: "heart",
    a: "#8d1238",
    b: "#ffffff",
  },
  {
    id: "y3",
    name: "Crown",
    back: "#4b2fb3",
    body: "#c7b5ff",
    face: "shades",
    item: "crown",
    a: "#ffd23f",
    b: "#e5305f",
  },
  {
    id: "y4",
    name: "Leaf",
    back: "#d8f3c4",
    body: "#2f9e5b",
    face: "calm",
    item: "leaf",
    a: "#17683a",
    b: "#a5e07e",
  },
  {
    id: "y5",
    name: "Bolt",
    back: "#15171f",
    body: "#ffd23f",
    face: "wow",
    item: "bolt",
    a: "#ffffff",
    b: "#ffffff",
  },
  {
    id: "y6",
    name: "Coffee",
    back: "#f0dcc0",
    body: "#8a5533",
    face: "sleepy",
    item: "cup",
    a: "#ffffff",
    b: "#2f9e5b",
  },
  {
    id: "y7",
    name: "Music",
    back: "#ff7a45",
    body: "#fff1d6",
    face: "wink",
    item: "note",
    a: "#15171f",
    b: "#15171f",
  },
  {
    id: "y8",
    name: "Star",
    back: "#1746c9",
    body: "#7cc7ff",
    face: "happy",
    item: "star",
    a: "#ffe066",
    b: "#ffe066",
  },
  {
    id: "y9",
    name: "Flower",
    back: "#fff0a8",
    body: "#ff8f1f",
    face: "glasses",
    item: "flower",
    a: "#e5305f",
    b: "#17683a",
  },
  {
    id: "y10",
    name: "Rocket",
    back: "#0c7f8c",
    body: "#f4f6f8",
    face: "shades",
    item: "rocket",
    a: "#ff5a4f",
    b: "#15171f",
  },
];

/** The filled pixels of an avatar, one entry per run of the same colour in a row. */
export function pixels(v: PixelAvatar): { x: number; y: number; w: number; fill: string }[] {
  const grid = BODY.map((row) => [...row].map((c) => (c === "#" ? v.body : "")));
  const paint = (rows: readonly string[], left: number, top: number, colours: Record<string, string>) =>
    rows.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c !== ".") grid[top + y]![left + x] = colours[c]!;
      }),
    );
  paint(FACES[v.face], 2, 6, { k: "#15171f", w: "#ffffff", p: "#ffb3c7" });
  paint(ITEMS[v.item], 6, 1, { a: v.a, b: v.b });
  return grid.flatMap((row, y) => {
    const runs: { x: number; y: number; w: number; fill: string }[] = [];
    row.forEach((fill, x) => {
      const last = runs.at(-1);
      if (last && last.fill === fill && last.x + last.w === x) last.w++;
      else if (fill) runs.push({ x, y, w: 1, fill });
    });
    return runs;
  });
}

/** Everyone starts with one of the ten; the same account always gets the same one. */
export function defaultAvatar(address: string | null): PixelAvatar {
  const sum = [...(address ?? "")].reduce((n, c) => n + c.charCodeAt(0), 0);
  return AVATARS[sum % AVATARS.length]!;
}
