/** Size of the grey thumbnail the camera is watched through. Tiny on purpose: it is compared several times a second. */
export const WATCH_W = 36;
export const WATCH_H = 48;

/** Average brightness difference per pixel below which two thumbnails count as "the phone is held still". */
const STILL = 7;
/** Above this the camera is looking at something else than last time. */
const NEW_SCENE = 13;
/** A blank wall or a covered lens has less detail than this. */
const DETAIL = 3;
/** Thumbnails in a row that must be still, so a quick pause while moving does not count. */
const HOLD = 2;

export function difference(a: Uint8Array, b: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return sum / a.length;
}

/** Furthest move that is followed, in thumbnail pixels. */
const REACH = 14;

/**
 * How far the picture moved from `a` to `b`, as shares of its width and height, or null when `b` shows something else.
 * The answer arrives seconds after the photo, and nobody holds a phone that still.
 */
export function moved(a: Uint8Array, b: Uint8Array): { x: number; y: number } | null {
  let best = { x: 0, y: 0, score: Infinity, diff: Infinity };
  for (let dy = -REACH; dy <= REACH; dy++)
    for (let dx = -REACH; dx <= REACH; dx++) {
      let sum = 0;
      let n = 0;
      for (let y = Math.max(0, -dy); y < Math.min(WATCH_H, WATCH_H - dy); y++)
        for (let x = Math.max(0, -dx); x < Math.min(WATCH_W, WATCH_W - dx); x++) {
          sum += Math.abs(a[y * WATCH_W + x]! - b[(y + dy) * WATCH_W + x + dx]!);
          n++;
        }
      const diff = sum / n;
      // Between equally good matches the smallest move wins.
      const score = diff + (Math.abs(dx) + Math.abs(dy)) * 0.05;
      if (score < best.score) best = { x: dx, y: dy, score, diff };
    }
  return best.diff < NEW_SCENE ? { x: best.x / WATCH_W, y: best.y / WATCH_H } : null;
}

/** How much neighbouring pixels differ. */
export function detail(grey: Uint8Array): number {
  let sum = 0;
  for (let i = 1; i < grey.length; i++) if (i % WATCH_W) sum += Math.abs(grey[i]! - grey[i - 1]!);
  return sum / grey.length;
}

/** RGBA pixels to one brightness byte each. */
export function toGrey(rgba: Uint8ClampedArray): Uint8Array {
  const out = new Uint8Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++)
    out[i] = (rgba[i * 4]! * 3 + rgba[i * 4 + 1]! * 6 + rgba[i * 4 + 2]!) / 10;
  return out;
}

/**
 * Decides when a photo is worth taking: the picture is still, shows something, and is not what was already tried. Feed
 * it thumbnails; `steady` fills up from 0 to 1 while the phone is held still.
 */
export function watcher() {
  let previous: Uint8Array | null = null;
  let tried: Uint8Array | null = null;
  let held = 0;
  return {
    see(grey: Uint8Array): { steady: number; take: boolean } {
      const still = !!previous && difference(previous, grey) < STILL && detail(grey) > DETAIL;
      const seenBefore = !!tried && difference(tried, grey) < NEW_SCENE;
      previous = grey;
      held = still && !seenBefore ? held + 1 : 0;
      const take = held >= HOLD;
      if (take) {
        tried = grey;
        held = 0;
      }
      return { steady: take ? 1 : held / HOLD, take };
    },
    /** Allows the same scene to be tried again. */
    forget() {
      tried = null;
      held = 0;
    },
  };
}
