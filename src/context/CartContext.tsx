import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useCatalog } from "./CatalogContext";
import { usePricing } from "./PricingContext";
import { sameLine, type BagItem, type LineKey } from "../lib/order";
import { MAX_QTY, type PriceMode } from "../lib/pricing";

type Toast = { id: number; message: string };

type CartContextValue = {
  /** The bag of the current price mode (retail and wholesale orders are kept apart). */
  items: BagItem[];
  /** Pieces in that bag. */
  count: number;
  /** Adds `qty` pieces of one size and colour, up to MAX_QTY for the mode, and shows `message`. */
  addToCart: (line: LineKey, qty: number, message: string) => void;
  setQty: (line: LineKey, qty: number) => void;
  remove: (line: LineKey) => void;
  clear: () => void;
  bagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  toast: Toast | null;
  dismissToast: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

/** One saved bag per mode, so switching to wholesale never mixes retail pieces into a wholesale order. */
const STORAGE_KEYS: Record<PriceMode, string> = {
  retail: "dubai-outfits-bag",
  wholesale: "dubai-outfits-bag-wholesale",
};

type Bags = Record<PriceMode, BagItem[]>;

/**
 * A saved bag, keeping only well-formed lines. Lines saved before colours existed have no colour ("").
 * Lines are checked against the catalogue later, once it has loaded (see CartProvider), so a reload
 * never empties the bag before the product list arrives.
 */
function readSavedBag(mode: PriceMode): BagItem[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEYS[mode]) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item: unknown): BagItem[] => {
      if (typeof item !== "object" || item === null) return [];
      const { productId, size, color, qty } = item as Record<string, unknown>;
      if (typeof productId !== "string" || typeof size !== "string") return [];
      if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) return [];
      return [{ productId, size, color: typeof color === "string" ? color : "", qty: Math.min(qty, MAX_QTY[mode]) }];
    });
  } catch {
    // Storage can be unavailable (private mode) or hold something unreadable: start empty.
    return [];
  }
}

function saveBag(mode: PriceMode, items: BagItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEYS[mode], JSON.stringify(items));
  } catch {
    // Ignore storage failures; the bag still works for this visit.
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { mode } = usePricing();
  const [bags, setBags] = useState<Bags>(() => ({ retail: readSavedBag("retail"), wholesale: readSavedBag("wholesale") }));
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const { products, verified } = useCatalog();
  const items = bags[mode];

  // Once the API has confirmed the catalogue, drop lines for pieces that are no longer sold (in both
  // bags). A fallback list (slow or failed API) is no proof that a piece is gone, so the saved bags
  // are left alone then.
  useEffect(() => {
    if (!verified) return;
    const ids = new Set(products.map((product) => product.id));
    setBags((current) => {
      const retail = current.retail.filter((item) => ids.has(item.productId));
      const wholesale = current.wholesale.filter((item) => ids.has(item.productId));
      if (retail.length === current.retail.length && wholesale.length === current.wholesale.length) return current;
      return {
        retail: retail.length === current.retail.length ? current.retail : retail,
        wholesale: wholesale.length === current.wholesale.length ? current.wholesale : wholesale,
      };
    });
  }, [products, verified]);

  // Keep each bag on this phone/computer so it survives a refresh.
  useEffect(() => saveBag("retail", bags.retail), [bags.retail]);
  useEffect(() => saveBag("wholesale", bags.wholesale), [bags.wholesale]);

  /** Change the bag of the current mode; returning the same array changes nothing. */
  const updateItems = useCallback(
    (change: (current: BagItem[]) => BagItem[]) =>
      setBags((current) => {
        const next = change(current[mode]);
        return next === current[mode] ? current : { ...current, [mode]: next };
      }),
    [mode]
  );

  const addToCart = useCallback(
    (line: LineKey, qty: number, message: string) => {
      const max = MAX_QTY[mode];
      updateItems((current) =>
        current.some((item) => sameLine(item, line))
          ? current.map((item) => (sameLine(item, line) ? { ...item, qty: Math.min(item.qty + qty, max) } : item))
          : [...current, { productId: line.productId, size: line.size, color: line.color, qty: Math.min(qty, max) }]
      );
      setToast({ id: Date.now(), message });
    },
    [mode, updateItems]
  );

  const setQty = useCallback(
    (line: LineKey, qty: number) => {
      const max = MAX_QTY[mode];
      updateItems((current) =>
        qty <= 0
          ? current.filter((item) => !sameLine(item, line))
          : current.map((item) => (sameLine(item, line) ? { ...item, qty: Math.min(qty, max) } : item))
      );
    },
    [mode, updateItems]
  );

  const remove = useCallback(
    (line: LineKey) => updateItems((current) => current.filter((item) => !sameLine(item, line))),
    [updateItems]
  );

  const clear = useCallback(() => updateItems(() => []), [updateItems]);

  const openBag = useCallback(() => {
    setToast(null);
    setBagOpen(true);
  }, []);
  const closeBag = useCallback(() => setBagOpen(false), []);
  const dismissToast = useCallback(() => setToast(null), []);

  // The confirmation stays long enough to reach its "View bag" button.
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const count = useMemo(() => items.reduce((sum, item) => sum + item.qty, 0), [items]);

  const value = useMemo(
    () => ({ items, count, addToCart, setQty, remove, clear, bagOpen, openBag, closeBag, toast, dismissToast }),
    [items, count, addToCart, setQty, remove, clear, bagOpen, openBag, closeBag, toast, dismissToast]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
