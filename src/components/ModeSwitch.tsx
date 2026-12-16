import { useId } from "react";
import { motion } from "framer-motion";
import { usePricing } from "../context/PricingContext";
import { useI18n } from "../i18n/context";
import type { PriceMode } from "../lib/pricing";
import { cn } from "../utils/cn";

const MODES: PriceMode[] = ["retail", "wholesale"];

/**
 * "Menudeo / Mayoreo": which prices the shop shows. The dark pill slides to the chosen side.
 * Two toggle buttons (aria-pressed) rather than tabs: it changes the prices, not the content shown.
 */
export function ModeSwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  const { mode, setMode } = usePricing();
  // Each switch on the page (collection header, phone menu) needs its own pill animation.
  const pillId = `mode-pill-${useId()}`;

  return (
    <div role="group" aria-label={t.a11y.modeGroup} className={cn("inline-flex rounded-full border border-line bg-tint p-1", className)}>
      {MODES.map((option) => {
        const active = option === mode;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            onClick={() => setMode(option)}
            className={cn(
              "relative isolate h-10 rounded-full px-5 text-[15px] font-bold transition-colors duration-300",
              active ? "text-white" : "text-ink/70 hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={pillId}
                aria-hidden="true"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-full bg-ink shadow-sm shadow-ink/20"
              />
            )}
            {t.mode[option]}
          </button>
        );
      })}
    </div>
  );
}
