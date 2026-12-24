"use client";

import { AnimatePresence, motion, useDragControls } from "motion/react";
import { createContext, useContext, useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/icons/icon";
import { Button, IconButton } from "@/components/ui/button";
import { usePhone } from "@/lib/hooks/use-phone";

/** Far or fast enough to mean "away with it" when a sheet is pulled down. */
const PULL_PX = 110;
const PULL_SPEED = 550;

export const DismissContext = createContext<() => void>(() => {});

/** Closes the nearest modal with its exit animation. */
export const useDismiss = () => useContext(DismissContext);

/**
 * Centered dialog, or on a phone a sheet that can be pulled down by its handle, on the native `<dialog>` element: focus trap, Escape and the backdrop come from the browser.
 * `locked` blocks closing while a wallet prompt is pending. `onClose` runs once the exit animation has finished.
 */
export function Modal({
  onClose,
  locked,
  labelledBy,
  wide,
  glass,
  header,
  aside,
  children,
}: {
  onClose: () => void;
  locked?: boolean;
  labelledBy?: string;
  /** For a grid that has more to show where there is room. */
  wide?: boolean;
  /** Stays in place while the content scrolls under it. */
  header?: ReactNode;
  /** Frosted card without a border, over a blurred page. */
  glass?: boolean;
  /** Decoration drawn on the dialog next to the card; clicks pass through it to the backdrop. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const phone = usePhone();
  const pull = useDragControls();
  const [open, setOpen] = useState(true);
  const dismiss = () => {
    if (!locked) setOpen(false);
  };

  return (
    <AnimatePresence onExitComplete={onClose}>
      {open && (
        <motion.dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          aria-labelledby={labelledBy}
          onCancel={(e) => {
            e.preventDefault();
            dismiss();
          }}
          onClick={(e) => e.target === e.currentTarget && dismiss()}
          className={`fixed inset-0 m-0 size-full max-h-none max-w-none items-center justify-center bg-transparent p-4 text-t1 open:flex phone:items-end phone:p-0 ${
            glass ? "backdrop:bg-scrim/70 backdrop:backdrop-blur-md" : "backdrop:bg-scrim"
          }`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          {aside}
          <motion.div
            className={`relative max-h-[min(86vh,760px)] w-full ${wide ? "max-w-210" : "max-w-110"} ${header ? "flex flex-col overflow-hidden" : "overflow-auto"} rounded-[40px] p-6 phone:max-h-[90dvh] phone:max-w-none phone:rounded-b-none phone:pt-0 phone:pb-[max(32px,env(safe-area-inset-bottom))] ${
              glass ? "glass" : "bg-s1"
            }`}
            initial={phone ? { y: "100%" } : { y: 16, scale: 0.96 }}
            animate={phone ? { y: 0 } : { y: 0, scale: 1 }}
            exit={phone ? { y: "100%" } : { y: 10, scale: 0.98 }}
            transition={
              phone
                ? { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                : { type: "spring", stiffness: 420, damping: 30 }
            }
            drag={phone && !locked ? "y" : false}
            // Only the handle starts it, so the sheet itself still scrolls.
            dragListener={false}
            dragControls={pull}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, d) => (d.offset.y > PULL_PX || d.velocity.y > PULL_SPEED) && dismiss()}
          >
            {phone && (
              <div
                aria-hidden
                onPointerDown={(e) => pull.start(e)}
                className="sticky top-0 z-10 -mx-6 grid h-8 touch-none place-items-center"
              >
                <span className="h-1.25 w-10 rounded-full bg-t3/50" />
              </div>
            )}
            <DismissContext.Provider value={() => setOpen(false)}>
              {header}
              {header ? (
                <div className="-mx-6 -mb-6 min-h-0 overflow-auto mask-[linear-gradient(transparent,#000_12px)] px-6 pt-3 pb-6 phone:mb-0 phone:pb-0">
                  {children}
                </div>
              ) : (
                children
              )}
            </DismissContext.Provider>
          </motion.div>
        </motion.dialog>
      )}
    </AnimatePresence>
  );
}

/** A modal with a titled header and a close button (hidden while locked). */
export function TitledModal({
  title,
  onClose,
  locked,
  wide,
  children,
}: {
  title: string;
  onClose: () => void;
  locked?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Modal
      onClose={onClose}
      locked={locked}
      labelledBy={id}
      wide={wide}
      glass
      header={
        <div className="mb-0.5 flex shrink-0 items-center justify-between gap-3">
          <h2 id={id} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          {!locked && <CloseButton />}
        </div>
      }
    >
      {children}
    </Modal>
  );
}

/** Closes the nearest modal. */
export function CloseButton() {
  const dismiss = useDismiss();
  return (
    <IconButton label="Close" onClick={dismiss}>
      <Icon name="close" />
    </IconButton>
  );
}

/** Spinner state shown while a wallet prompt or network step is pending. */
export function WaitState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-3 pt-6 pb-2 phone:min-h-72 phone:justify-center phone:pt-0 phone:pb-6 lg:min-h-80 lg:justify-center lg:pt-0 text-center">
      <div className="size-14 animate-spin rounded-full border-[3px] border-s2 border-t-ac" />
      <b>{title}</b>
      {hint && <p className="text-t2">{hint}</p>}
    </div>
  );
}

/** Round tick that pops in, shared by the success state and the result screen. */
export function SuccessTick({ size = 56 }: { size?: number }) {
  return (
    <motion.div
      className="flex items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--pos)_16%,transparent)] text-pos"
      style={{ width: size, height: size }}
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 18 }}
    >
      <Icon name="tick" size={28} />
    </motion.div>
  );
}

/** Success state with one action that closes the modal. */
export function DoneState({ title, hint, action }: { title: string; hint?: string; action: string }) {
  const dismiss = useDismiss();
  return (
    <>
      <div className="flex flex-col items-center gap-3 pt-6 pb-2 text-center">
        <SuccessTick />
        <b className="text-lg">{title}</b>
        {hint && <p className="text-t2">{hint}</p>}
      </div>
      <Button variant="primary" wide className="mt-3" onClick={dismiss}>
        {action}
      </Button>
    </>
  );
}
