import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useCatalog } from "./CatalogContext";
import type { Product, Sale } from "../lib/catalog";
import { saleIsLive, unitPrice, type PriceMode, type UnitPrice } from "../lib/pricing";

type PricingContextValue = {
  /** Retail ("Menudeo") or wholesale ("Mayoreo") prices; each mode has its own bag. */
  mode: PriceMode;
  setMode: (mode: PriceMode) => void;
  /** The flash sale while it is live, else null. Changes when the sale starts or ends, never every second. */
  sale: Sale | null;
  /** What one piece costs right now in the current mode, sale included. */
  priceOf: (product: Pick<Product, "price" | "wholesalePrice">) => UnitPrice;
  /**
   * Call right before sending an order: false when the sale on screen has already ended by the wall clock
   * (a timer missed while the device slept). The prices then update at once, so the customer sends what
   * they see; the caller should not send this time.
   */
  pricesCurrent: () => boolean;
};

const PricingContext = createContext<PricingContextValue | null>(null);

const MODE_KEY = "dubai-outfits-mode";
/** setTimeout's longest delay (about 24.8 days); a later end is reached in several waits. */
const MAX_DELAY = 2 ** 31 - 1;

function readSavedMode(): PriceMode {
  try {
    return window.localStorage.getItem(MODE_KEY) === "wholesale" ? "wholesale" : "retail";
  } catch {
    // Storage unavailable (private mode): retail, like a first visit.
    return "retail";
  }
}

/**
 * The time prices are worked out at. It only moves when the sale's end time passes, so the cards, the
 * quick view and the bag re-render once when the sale ends instead of every second (the banner's
 * countdown ticks on its own, see SaleBanner).
 *
 * A timer alone is not enough: it does not count the time a phone sleeps, a background tab is frozen or
 * the page waits in the back-forward cache, so it would fire long after the end. Coming back to the page
 * therefore checks the wall clock again (and re-arms the timer from it).
 */
function usePriceClock(sale: Sale | null): { now: number; resync: () => void } {
  const [now, setNow] = useState(() => Date.now());
  const endsAt = sale?.active && sale.endsAt ? Date.parse(sale.endsAt) : Number.NaN;

  useEffect(() => {
    if (!Number.isFinite(endsAt) || now >= endsAt) return;
    let timer = 0;
    const check = () => {
      window.clearTimeout(timer);
      const left = endsAt - Date.now();
      // Over (also when it ended while the catalogue was loading): move the clock, which re-renders the prices.
      if (left <= 0) setNow(Date.now());
      else timer = window.setTimeout(check, Math.min(left, MAX_DELAY));
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [endsAt, now]);

  const resync = useCallback(() => setNow(Date.now()), []);
  return { now, resync };
}

export function PricingProvider({ children }: { children: ReactNode }) {
  const { sale: savedSale } = useCatalog();
  const [mode, setModeState] = useState<PriceMode>(readSavedMode);
  const { now, resync } = usePriceClock(savedSale);
  const sale = saleIsLive(savedSale, now) ? savedSale : null;

  const setMode = useCallback((next: PriceMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(MODE_KEY, next);
    } catch {
      // Ignore storage failures; the mode still applies for this visit.
    }
  }, []);

  const priceOf = useCallback(
    (product: Pick<Product, "price" | "wholesalePrice">) => unitPrice(product, mode, sale, now),
    [mode, sale, now]
  );

  const pricesCurrent = useCallback(() => {
    if (!sale || saleIsLive(sale, Date.now())) return true;
    resync();
    // Wholesale prices never get the sale, so a wholesale order is still right as shown.
    return mode === "wholesale";
  }, [sale, mode, resync]);

  const value = useMemo(() => ({ mode, setMode, sale, priceOf, pricesCurrent }), [mode, setMode, sale, priceOf, pricesCurrent]);

  return <PricingContext.Provider value={value}>{children}</PricingContext.Provider>;
}

export function usePricing() {
  const ctx = useContext(PricingContext);
  if (!ctx) throw new Error("usePricing must be used within a PricingProvider");
  return ctx;
}
