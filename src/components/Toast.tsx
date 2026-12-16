import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { usePricing } from "../context/PricingContext";
import { useI18n } from "../i18n/context";

/** Confirmation shown after adding a product to the bag, with a shortcut to open the bag. */
export default function Toast() {
  const { toast, dismissToast, openBag } = useCart();
  const { mode } = usePricing();
  const { t } = useI18n();

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex justify-center px-4 sm:bottom-6"
    >
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto flex w-full max-w-lg items-center gap-3 rounded-full bg-ink py-2 pl-5 pr-2 text-white shadow-lg shadow-ink/20"
          >
            <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="flex-1 text-[15px] leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={openBag}
              className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink transition-colors hover:bg-tint"
            >
              {mode === "wholesale" ? t.bag.viewWholesale : t.bag.view}
            </button>
            <button
              type="button"
              onClick={dismissToast}
              aria-label={t.a11y.closeNotification}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
