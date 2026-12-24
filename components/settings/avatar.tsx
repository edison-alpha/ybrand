"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons/icon";
import { TitledModal } from "@/components/ui/modal";
import { useSession } from "@/components/wallet/session-context";
import { AVATARS, defaultAvatar, GRID, pixels, type PixelAvatar } from "@/lib/avatars";
import { AVATAR, useLocalText } from "@/lib/hooks/use-local-flag";

/** Own photos are cut to a square of this many pixels and kept on the device only. */
const PHOTO = 256;
const isPhoto = (v: string) => v.startsWith("data:image/jpeg;base64,");

function Pixels({ v }: { v: PixelAvatar }) {
  return (
    // Two pixels of margin keep the arms inside the round frame.
    <svg
      viewBox={`-2 -2 ${GRID + 4} ${GRID + 4}`}
      className="size-full"
      style={{ background: v.back }}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {pixels(v).map((p) => (
        <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={p.w} height={1} fill={p.fill} />
      ))}
    </svg>
  );
}

/** What to show for the stored choice: an own photo, a chosen character or the account's first one. */
function useAvatar() {
  const { address } = useSession();
  const [saved, save] = useLocalText(AVATAR);
  const photo = isPhoto(saved) ? saved : null;
  const pixel = AVATARS.find((a) => a.id === saved) ?? defaultAvatar(address);
  return { photo, pixel, save };
}

export function Avatar({ size }: { size: number }) {
  const { photo, pixel } = useAvatar();
  return (
    <span
      className="coin block shrink-0 overflow-hidden rounded-full"
      style={{ width: size, height: size, "--u": `${size / 44}px` } as CSSProperties}
      aria-hidden
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="size-full object-cover" />
      ) : (
        <Pixels v={pixel} />
      )}
    </span>
  );
}

/** The way into Settings, at the top right of the home and wallet pages. */
export function SettingsLink() {
  return (
    <Link
      href="/settings"
      aria-label="Settings"
      className="relative block shrink-0 rounded-full transition active:scale-90"
    >
      <Avatar size={46} />
      <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-white text-[#101218] shadow-pop">
        <Icon name="settings" size={16} />
      </span>
    </Link>
  );
}

async function square(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO;
  canvas.height = PHOTO;
  canvas
    .getContext("2d")!
    .drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, PHOTO, PHOTO);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** The big picture at the top of Settings. Tapping it opens the ten characters and the photo button. */
export function AvatarEditor() {
  const { photo, pixel, save } = useAvatar();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    try {
      save(await square(file));
      setError(null);
    } catch {
      setError("We can't open that file. Choose a JPG or PNG photo.");
    }
  };

  const big = (size: number) => (
    <span className="relative block" style={{ width: size, height: size }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={photo ?? pixel.id}
          className="absolute inset-0"
          initial={{ scale: 0.5, rotate: -14, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0, transition: { duration: 0.12 } }}
          transition={{ type: "spring", stiffness: 380, damping: 17 }}
        >
          <Avatar size={size} />
        </motion.span>
      </AnimatePresence>
    </span>
  );

  return (
    <>
      <button
        type="button"
        aria-label="Change your picture"
        onClick={() => setOpen(true)}
        className="relative mx-auto block rounded-full transition active:scale-95"
      >
        {big(112)}
        <span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full bg-ac text-acink">
          <Icon name="edit" size={18} />
        </span>
      </button>

      {open && (
        <TitledModal title="Your picture" onClose={() => setOpen(false)}>
          <div className="grid place-items-center pt-1 pb-5">{big(120)}</div>
          <ul className="grid grid-cols-5 gap-2.5">
            {AVATARS.map((v, i) => {
              const on = !photo && v.id === pixel.id;
              return (
                <motion.li
                  key={v.id}
                  initial={{ opacity: 0, scale: 0.5, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.1 + i * 0.03 }}
                >
                  <motion.button
                    type="button"
                    aria-label={v.name}
                    aria-pressed={on}
                    onClick={() => save(v.id)}
                    whileTap={{ scale: 0.86 }}
                    className={`block aspect-square w-full rounded-full border-3 p-0.75 ${on ? "border-t1" : "border-transparent"}`}
                  >
                    <span
                      className="coin block size-full overflow-hidden rounded-full"
                      style={{ "--u": "1.2px" } as CSSProperties}
                    >
                      <Pixels v={v} />
                    </span>
                  </motion.button>
                </motion.li>
              );
            })}
          </ul>
          {error && (
            <p role="alert" className="mt-4 text-center text-neg">
              {error}
            </p>
          )}
          <label className="mt-5 flex h-13 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-ac text-base font-semibold text-acink transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-t1 active:scale-[.98]">
            <Icon name="gallery" />
            Use your own photo
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                void pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <p className="mt-3 text-center text-[14px] text-t2">Your photo stays on this device.</p>
        </TitledModal>
      )}
    </>
  );
}
