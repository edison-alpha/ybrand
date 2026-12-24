"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { Found, Market } from "@ybrand/sdk";
import { Icon } from "@/components/icons/icon";
import { Miss, type MissInfo } from "@/components/scan/miss";
import { BY_HAND, RECEIPTS, SHELF, useLocalFlag, writeLocal } from "@/lib/hooks/use-local-flag";
import { Answer, Earlier, findKey, Locks, type Area, type Shown } from "@/components/scan/found";
import { api, messageOf } from "@/lib/api";
import { inCatalog, savedLogo } from "@/lib/catalog";
import { addReceipt, parseReceipts, receiptId } from "@/lib/receipts";
import { addTo, parseShelf } from "@/lib/shelf";
import { moved, toGrey, WATCH_H, WATCH_W, watcher } from "@/lib/steady";

/** Long side of the picture that is sent: enough to read a logo, quick on mobile data. */
const MAX_SIDE = 768;
/** A receipt has small print. */
const MAX_SIDE_RECEIPT = 1600;
const WATCH_MS = 180;
/** Pictures the camera may send by itself in one visit. After that only the button does. */
const AUTO_MAX = 30;

/** The page theme does not apply over a live picture, so rises and falls always use the light-on-dark colours. */
const ON_VIDEO = { "--pos": "#5fe3a1", "--neg": "#ff9a9e", "--s2": "#454b59" } as CSSProperties;
/** Longest wait for a logo picture before the answer is shown without it. */
const LOGO_WAIT = 1_200;
const WHOLE: Area = { left: 0, top: 0, width: 1, height: 1 };

type Box = { x: number; y: number; w: number; h: number };
type Photo = { src: string; area: Area };
type Mode = "brand" | "receipt";

function draw(source: CanvasImageSource, from: Box, side: number): string {
  const k = Math.min(1, side / Math.max(from.w, from.h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(from.w * k);
  canvas.height = Math.round(from.h * k);
  canvas
    .getContext("2d")!
    .drawImage(source, from.x, from.y, from.w, from.h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

/** Our own name and saved logo for companies in the catalogue, the same as on the home screen. */
const known = (b: Market): Market => ({
  ...b,
  name: inCatalog(b.id)?.name ?? b.name,
  image: savedLogo(b.id) ?? b.image,
});

/** The logos are the animation, so they have to be there when it starts. */
async function loadLogos(found: Found[]) {
  const all = found
    .flatMap((f) => [f.brand, ...f.similar])
    .map((b) => {
      if (!b?.image) return;
      const img = new Image();
      img.src = b.image;
      return img.decode().catch(() => undefined);
    });
  await Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, LOGO_WAIT))]);
}

/** The part of the frame that is on screen: the video covers the page, so its sides are cut off. */
function onScreen(v: HTMLVideoElement): Box {
  const k = Math.max(v.clientWidth / v.videoWidth, v.clientHeight / v.videoHeight);
  const w = v.clientWidth / k;
  const h = v.clientHeight / k;
  return { x: (v.videoWidth - w) / 2, y: (v.videoHeight - h) / 2, w, h };
}

/** The small grey copy of the view that movement is read from. */
function thumbnail(g: CanvasRenderingContext2D, v: HTMLVideoElement): Uint8Array {
  const b = onScreen(v);
  g.drawImage(v, b.x, b.y, b.w, b.h, 0, 0, WATCH_W, WATCH_H);
  return toGrey(g.getImageData(0, 0, WATCH_W, WATCH_H).data);
}

function watchCanvas(): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = WATCH_W;
  canvas.height = WATCH_H;
  return canvas.getContext("2d", { willReadFrequently: true })!;
}

const sameBrands = (a: Found[], b: Found[]) =>
  a.length === b.length && a.every((f) => b.some((o) => o.company === f.company));

/**
 * The finds of this visit, put aside while the person looks at one of the companies, so coming back to the camera still
 * shows them. Closing the camera ends the visit.
 */
let aside: Found[] = [];

/** Where a whole photo lies on the page, as shares of it. */
function fitted(w: number, h: number): Area {
  const k = Math.min(window.innerWidth / w, window.innerHeight / h);
  const width = (w * k) / window.innerWidth;
  const height = (h * k) / window.innerHeight;
  return { left: (1 - width) / 2, top: (1 - height) / 2, width, height };
}

/**
 * A live scanner. Nothing has to be pressed: whenever the picture holds still on something new it is checked, and the
 * companies found lock onto their products. The view stays live, so pointing at the next thing replaces the answer.
 * A receipt is read once, at the press of the button, and opens as a page of its own.
 */
export function Scanner({ start }: { start: Mode }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(start);
  const receipt = mode === "receipt";
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const watch = useRef(watcher());
  const autos = useRef(0);
  /** Counts lookups, so an answer that arrives after closing or after a newer picture is dropped. */
  const turn = useRef(0);
  const [camera, setCamera] = useState<"starting" | "on" | "off">("starting");
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);
  /** Everything found since the camera opened, newest first. */
  const [finds, setFinds] = useState<Found[]>(() => aside);
  const [problem, setProblem] = useState<MissInfo | null>(null);
  /** Nothing found in the live view. The camera keeps looking, so this only informs. */
  const [miss, setMiss] = useState<MissInfo | null>(null);
  const [byHand] = useLocalFlag(BY_HAND);
  const [steady, setSteady] = useState(0);
  const [torch, setTorch] = useState<boolean | null>(null);
  const [dropping, setDropping] = useState(false);

  useEffect(() => {
    aside = [];
  }, []);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let gone = false;
    (async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (gone) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        video.current!.srcObject = s;
        await video.current!.play();
        track.current = s.getVideoTracks()[0] ?? null;
        const can = track.current?.getCapabilities?.() as { torch?: boolean } | undefined;
        if (can?.torch) setTorch(false);
        setCamera("on");
      } catch {
        if (!gone) setCamera("off");
      }
    })();
    return () => {
      gone = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  /** `file` is a photo from the gallery and where it lies on the page. Without it, the live view is checked. */
  const look = useCallback(async (file?: Photo) => {
    const mine = ++turn.current;
    const v = video.current!;
    const g = file ? null : watchCanvas();
    const before = g && thumbnail(g, v);
    const image = file?.src ?? draw(v, onScreen(v), MAX_SIDE);
    setBusy(true);
    setMiss(null);
    setSteady(0);
    try {
      const { found: seen, thing } = await api.scan(image);
      if (mine !== turn.current) return;
      const found = seen.map((f) => ({
        ...f,
        brand: f.brand && known(f.brand),
        similar: f.similar.map(known),
      }));
      if (found.length) {
        await loadLogos(found);
        if (mine !== turn.current) return;
        navigator.vibrate?.(18);
        const shift = g && before && moved(before, thumbnail(g, v));
        const area = file?.area ?? (shift ? { ...WHOLE, left: shift.x, top: shift.y } : WHOLE);
        // When something else is in view by now, the outline goes to the middle instead of onto the wrong thing.
        const placed = file || shift ? found : found.map((f) => ({ ...f, box: null }));
        writeLocal(SHELF, (text) =>
          JSON.stringify(
            addTo(
              parseShelf(text),
              found.map((f) => ({
                brand: f.brand?.id ?? null,
                name: f.brand?.name ?? f.company,
                product: f.product,
                logo: f.brand ? f.brand.image : f.logo,
                fact: f.fact,
              })),
            ),
          ),
        );
        const keys = found.map(findKey);
        setFinds((old) => [...found, ...old.filter((f) => !keys.includes(findKey(f)))]);
        // The same answer again must not replay over the card someone is reading.
        setShown((now) => (now && sameBrands(now.found, found) ? now : { key: mine, found: placed, area }));
      } else {
        const info = {
          key: mine,
          title: thing ? `Looks like ${thing}` : "Nothing to read here",
          detail: /receipt|bill|invoice/i.test(thing ?? "")
            ? "Choose Receipt at the top to read it."
            : "We can't see a brand on it. Turn the logo to the camera or move closer.",
        };
        navigator.vibrate?.([12, 60, 12]);
        if (file && /receipt|bill|invoice/i.test(thing ?? "")) setProblem(info);
        else if (file)
          setProblem({ ...info, detail: "We can't see a brand on it. Try a photo where the logo shows." });
        // A glance at the table must not take away the answer someone is still reading.
        else setMiss(info);
      }
    } catch (e) {
      if (mine !== turn.current) return;
      setShown(null);
      setProblem({ key: mine, title: "That scan didn't work", detail: messageOf(e) });
    }
    setBusy(false);
  }, []);

  /** Without `file` the live view is read. */
  const read = async (file?: Photo) => {
    const mine = ++turn.current;
    const v = video.current!;
    const src = file?.src ?? draw(v, onScreen(v), MAX_SIDE_RECEIPT);
    // The picture stands still while it is read, so the phone can be put down.
    if (!file) setPhoto({ src, area: WHOLE });
    setBusy(true);
    try {
      const r = await api.receipt(src);
      if (mine !== turn.current) return;
      if (r.items.length) {
        navigator.vibrate?.(18);
        const id = receiptId(r);
        const items = r.items.map((i) => ({ ...i, brand: i.brand && known(i.brand) }));
        writeLocal(RECEIPTS, (text) => JSON.stringify(addReceipt(parseReceipts(text), { ...r, items }, id)));
        return router.push(`/receipt/${id}`);
      }
      navigator.vibrate?.([12, 60, 12]);
      setProblem({
        key: mine,
        title: "No receipt to read",
        detail: "Lay it flat in good light, with every line in the picture.",
      });
    } catch (e) {
      if (mine !== turn.current) return;
      setProblem({ key: mine, title: "That scan didn't work", detail: messageOf(e) });
    }
    setBusy(false);
  };

  const watching = camera === "on" && !busy && !photo && !problem;
  useEffect(() => {
    if (!watching || receipt) return;
    const g = watchCanvas();
    const timer = setInterval(() => {
      const v = video.current;
      if (!v?.videoWidth || document.hidden || byHand || autos.current >= AUTO_MAX) return;
      const now = watch.current.see(thumbnail(g, v));
      setSteady(now.steady);
      if (!now.take) return;
      autos.current++;
      void look();
    }, WATCH_MS);
    return () => clearInterval(timer);
  }, [watching, receipt, look, byHand]);

  /** Back to the live view, ready to look at the same thing again. */
  const reset = () => {
    turn.current++;
    watch.current.forget();
    setBusy(false);
    setMiss(null);
    setPhoto(null);
    setShown(null);
    setProblem(null);
  };

  /** One of the earlier finds, instead of whatever is on screen now. */
  const openAgain = (f: Found) => {
    reset();
    setShown({ key: turn.current, found: [f], area: WHOLE, again: true });
  };

  const fromFile = async (file: File | undefined) => {
    if (!file) return;
    reset();
    try {
      const bmp = await createImageBitmap(file);
      const whole = { x: 0, y: 0, w: bmp.width, h: bmp.height };
      const src = draw(bmp, whole, receipt ? MAX_SIDE_RECEIPT : MAX_SIDE);
      const area = fitted(bmp.width, bmp.height);
      bmp.close();
      setPhoto({ src, area });
      await (receipt ? read : look)({ src, area });
    } catch {
      setProblem({ key: 0, title: "We can't open that file", detail: "Choose a JPG or PNG photo." });
    }
  };

  // On a computer the picture is often a file or a screenshot, so it can be pasted or dropped anywhere.
  const onPaste = useEffectEvent((e: ClipboardEvent) => {
    const file = e.clipboardData?.files[0];
    if (file) void fromFile(file);
  });
  useEffect(() => {
    const paste = (e: ClipboardEvent) => onPaste(e);
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, []);

  const toggleTorch = async () => {
    const next = !torch;
    try {
      await track.current?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] });
      setTorch(next);
    } catch {
      setTorch(null);
    }
  };

  const tip = receipt
    ? busy
      ? "Reading your receipt"
      : camera !== "on" || photo || problem
        ? null
        : "Fit the receipt inside"
    : busy
      ? shown
        ? "Looking again"
        : "Finding the company"
      : camera !== "on" || photo || problem
        ? null
        : shown
          ? shown.again
            ? "Found earlier"
            : "Added to your shelf"
          : byHand || autos.current >= AUTO_MAX
            ? "Tap the button to scan"
            : miss
              ? "Still looking"
              : "Point at any product or logo";

  return (
    <MotionConfig reducedMotion="user">
      <main
        style={ON_VIDEO}
        className="fixed inset-0 overflow-hidden bg-[#101218] text-white"
        onClickCapture={(e) => {
          if ((e.target as Element).closest('a[href^="/brand/"]')) aside = finds;
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDropping(false);
          void fromFile(e.dataTransfer.files[0]);
        }}
      >
        <h1 className="sr-only">{receipt ? "Scan a receipt" : "Scan a product or logo"}</h1>
        <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.src}
            alt="Your photo"
            className="absolute inset-0 size-full bg-[#101218] object-contain"
          />
        )}

        <AnimatePresence>
          {!shown && !problem && (busy || camera === "on") && (
            <Frame key={mode} tall={receipt} steady={steady} busy={busy} missed={miss?.key ?? 0} />
          )}
        </AnimatePresence>
        {shown && !shown.again && <Locks key={shown.key} shown={shown} />}

        {dropping && (
          <div className="pointer-events-none absolute inset-4 z-20 grid place-items-center rounded-[40px] border-4 border-dashed border-white bg-black/50">
            <p className="text-[26px] font-bold tracking-tight">Drop the photo to scan it</p>
          </div>
        )}

        <div className="absolute inset-x-4 top-[max(14px,env(safe-area-inset-top))] flex items-center gap-3">
          <Link
            href="/"
            aria-label="Close the camera"
            className="glass-video grid size-11 shrink-0 place-items-center rounded-full transition active:scale-95"
          >
            <Icon name="close" />
          </Link>
          <div aria-live="polite" className="flex flex-1 justify-center">
            {tip && (
              <motion.p
                key={tip}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-video rounded-full px-5 py-2.5 text-center text-[15px] font-semibold"
              >
                {tip}
              </motion.p>
            )}
          </div>
          <span className="w-11" />
        </div>

        <div
          role="radiogroup"
          aria-label="What to scan"
          className="glass-video absolute top-[calc(max(14px,env(safe-area-inset-top))+56px)] left-1/2 z-10 flex -translate-x-1/2 rounded-full p-1"
        >
          {(["brand", "receipt"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={m === mode}
              onClick={() => {
                if (m === mode) return;
                reset();
                setMode(m);
              }}
              className="relative h-11 rounded-full px-5 text-[15px] font-semibold transition aria-checked:text-black"
            >
              {m === mode && (
                <motion.span
                  layoutId="scan-mode"
                  className="absolute inset-0 rounded-full bg-white"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{m === "brand" ? "Brand" : "Receipt"}</span>
            </button>
          ))}
        </div>

        {camera === "off" && !photo && !problem && (
          <div className="glass-video absolute inset-x-4 top-1/3 mx-auto max-w-100 rounded-[28px] p-6 text-center">
            <h2 className="text-[20px] font-bold">The camera is off</h2>
            <p className="mt-1.5">
              Allow camera access in your browser settings, or choose a photo you already have.
            </p>
            <PhotoInput
              onFile={fromFile}
              className="mt-5 flex h-13 items-center justify-center gap-2.5 rounded-full bg-white text-[17px] font-semibold text-black"
            >
              <Icon name="gallery" /> Choose a photo
            </PhotoInput>
            <p className="mt-3 hidden text-[15px] lg:block">You can also drop or paste one here.</p>
          </div>
        )}

        <div className="absolute inset-x-4 bottom-[max(20px,env(safe-area-inset-bottom))] flex flex-col items-center">
          {shown ? (
            <Answer key={shown.key} shown={shown} onClose={reset} />
          ) : problem ? (
            <Miss key={problem.key} info={problem} onRetry={reset} />
          ) : (
            <>
              {miss && <Miss key={miss.key} info={miss} />}
              {(camera !== "off" || photo) && (
                <div className="grid w-full max-w-80 grid-cols-3 items-center justify-items-center">
                  <PhotoInput
                    onFile={fromFile}
                    className="glass-video grid size-13 place-items-center rounded-full"
                  >
                    <Icon name="gallery" size={24} />
                    <span className="sr-only">Choose a photo</span>
                  </PhotoInput>
                  <button
                    type="button"
                    aria-label="Scan now"
                    disabled={!watching}
                    onClick={() => void (receipt ? read() : look())}
                    className="glass-video grid size-20 place-items-center rounded-full transition active:scale-95 disabled:opacity-40"
                  >
                    <span className="size-16 rounded-full bg-white" />
                  </button>
                  {torch != null && (
                    <button
                      type="button"
                      aria-label="Light"
                      aria-pressed={torch}
                      onClick={() => void toggleTorch()}
                      className="glass-video grid size-13 place-items-center rounded-full transition active:scale-95 aria-pressed:bg-white aria-pressed:text-black"
                    >
                      <Icon name="flash" size={24} />
                    </button>
                  )}
                </div>
              )}
              <p className="glass-video mt-4 rounded-full px-4 py-1.5 text-center text-[13px]">
                {receipt
                  ? "Our AI reads the photo, and we don't keep it"
                  : camera === "off"
                    ? "The photo you choose goes to our AI"
                    : byHand
                      ? "The button sends a photo to our AI"
                      : "Holding still sends a photo to our AI"}
              </p>
            </>
          )}
          {!receipt && finds.length > 0 && <Earlier finds={finds} shown={shown} onOpen={openAgain} />}
        </div>
      </main>
    </MotionConfig>
  );
}

function PhotoInput(p: {
  onFile: (file: File | undefined) => Promise<void>;
  className: string;
  children: ReactNode;
}) {
  return (
    <label
      className={`cursor-pointer transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white active:scale-95 ${p.className}`}
    >
      {p.children}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void p.onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}

const CORNERS = [
  "top-0 left-0 rounded-tl-[40px] border-t-4 border-l-4",
  "top-0 right-0 rounded-tr-[40px] border-t-4 border-r-4",
  "bottom-0 left-0 rounded-bl-[40px] border-b-4 border-l-4",
  "right-0 bottom-0 rounded-br-[40px] border-r-4 border-b-4",
];

/** Closes in as the phone is held still, and shakes its head when `missed` changes. While the answer is on its way, a bar sweeps through it. */
function Frame({
  steady,
  busy,
  missed,
  tall,
}: {
  steady: number;
  busy: boolean;
  missed: number;
  /** For the long strip of a receipt. */
  tall: boolean;
}) {
  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute left-1/2 ${tall ? "top-[47%] h-[56vh] w-[min(78vw,360px)]" : "top-[42%] h-[min(46vh,360px)] w-[min(74vw,320px)]"}`}
      style={{ x: "-50%", y: "-50%" }}
      initial={{ scale: 1.2, opacity: 0 }}
      animate={{ scale: busy ? 0.86 : 1 - steady * 0.1, opacity: busy ? 1 : 0.75 + steady * 0.25 }}
      exit={{ scale: 0.7, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
    >
      <motion.div
        key={missed}
        className="absolute inset-0"
        animate={missed ? { x: [0, -16, 14, -9, 6, 0] } : undefined}
        transition={{ duration: 0.5 }}
      >
        {CORNERS.map((c) => (
          <span
            key={c}
            className={`absolute size-15 border-white drop-shadow-[0_0_3px_rgb(0_0_0/.6)] ${c}`}
          />
        ))}
      </motion.div>
      {busy && (
        <motion.span
          className="absolute inset-x-5 h-1 rounded-full bg-white shadow-[0_0_4px_rgb(0_0_0/.5)]"
          initial={{ top: "8%" }}
          animate={{ top: "90%" }}
          transition={{ duration: 0.95, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }}
        />
      )}
    </motion.div>
  );
}
