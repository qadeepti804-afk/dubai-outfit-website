import { motion } from "framer-motion";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { ease } from "../lib/motion";
import { useMediaQuery } from "./ui";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0 && !el.closest("[inert]")
  );
}

let locks = 0;
function lockScroll() {
  if (locks++ === 0) document.documentElement.style.overflow = "hidden";
}
function unlockScroll() {
  if (--locks === 0) document.documentElement.style.overflow = "";
}

type DialogProps = {
  /** Escape, the backdrop or a close button. Ignored while `busy`. */
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  /** sheet: full screen on phones, side panel on larger screens. alert: small centred card. */
  variant: "sheet" | "alert";
  busy?: boolean;
  children: ReactNode;
};

/**
 * Modal dialog with a focus trap, Escape to close and focus restored afterwards.
 * Render it inside <AnimatePresence> so it can animate out.
 */
export function Dialog({ onClose, labelledBy, describedBy, variant, busy = false, children }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  const wide = useMediaQuery("(min-width: 640px)");
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const node = ref.current;
    if (node) {
      const target = node.querySelector<HTMLElement>("[data-autofocus]") ?? focusables(node)[0] ?? node;
      target.focus({ preventScroll: true });
    }
    lockScroll();
    return () => {
      unlockScroll();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  const requestClose = () => {
    if (!busyRef.current) onClose();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      requestClose();
      return;
    }
    if (event.key !== "Tab" || !ref.current) return;
    event.stopPropagation();
    const items = focusables(ref.current);
    if (items.length === 0) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === ref.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const sheet = variant === "sheet";
  const panelMotion = sheet
    ? wide
      ? { initial: { x: 48, opacity: 0 }, animate: { x: 0, opacity: 1 }, exit: { x: 48, opacity: 0 } }
      : { initial: { y: 40, opacity: 0 }, animate: { y: 0, opacity: 1 }, exit: { y: 40, opacity: 0 } }
    : { initial: { scale: 0.96, opacity: 0 }, animate: { scale: 1, opacity: 1 }, exit: { scale: 0.97, opacity: 0 } };

  return (
    <div
      className={
        sheet
          ? "fixed inset-0 z-[70] flex justify-end"
          : "fixed inset-0 z-[80] flex items-end justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center"
      }
    >
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={requestClose}
      />
      <motion.div
        ref={ref}
        role={sheet ? "dialog" : "alertdialog"}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        {...panelMotion}
        transition={{ duration: 0.35, ease }}
        className={
          sheet
            ? "relative flex h-full w-full flex-col bg-paper shadow-2xl shadow-ink/20 outline-none sm:max-w-[560px] sm:rounded-l-[2rem]"
            : "relative w-full max-w-sm rounded-3xl bg-paper p-6 shadow-2xl shadow-ink/25 outline-none"
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
