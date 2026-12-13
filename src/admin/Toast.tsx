import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAdminI18n } from "./i18n";

type ToastKind = "success" | "error";
type ToastItem = { id: number; kind: ToastKind; message: string };
type ToastApi = { showToast: (kind: ToastKind, message: string) => void };

const Ctx = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const value = useContext(Ctx);
  if (!value) throw new Error("useToast must be used inside ToastProvider");
  return value;
}

/** One message at a time at the bottom of the screen; errors stay longer than confirmations. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useAdminI18n();
  const [toast, setToast] = useState<ToastItem | null>(null);
  const nextId = useRef(1);

  const showToast = useCallback((kind: ToastKind, message: string) => {
    setToast({ id: nextId.current++, kind, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.kind === "error" ? 12000 : 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const api = useMemo(() => ({ showToast }), [showToast]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[90] flex justify-center px-4 sm:bottom-6">
        {/* Two live regions so errors are announced right away and confirmations politely. */}
        <div role="status" aria-live="polite" className="sr-only">
          {toast?.kind === "success" ? toast.message : ""}
        </div>
        <div role="alert" aria-live="assertive" className="sr-only">
          {toast?.kind === "error" ? toast.message : ""}
        </div>
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25 }}
              className={`pointer-events-auto flex w-full max-w-lg items-start gap-3 rounded-3xl py-3 pl-4 pr-2 text-white shadow-xl ${
                toast.kind === "error" ? "bg-brand-deep shadow-brand-deep/25" : "bg-ink shadow-ink/25"
              }`}
            >
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/15">
                {toast.kind === "error" ? (
                  <CircleAlert className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Check className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <p aria-hidden="true" className="flex-1 py-0.5 text-[15px] leading-snug">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label={t.toast.dismiss}
                className="-my-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
