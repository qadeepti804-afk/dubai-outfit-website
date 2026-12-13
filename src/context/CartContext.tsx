import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useCatalog } from "./CatalogContext";
import { MAX_QTY, type BagItem } from "../lib/order";

type Toast = { id: number; message: string };

type CartContextValue = {
  items: BagItem[];
  count: number;
  addToCart: (productId: string, size: string, message: string) => void;
  setQty: (productId: string, size: string, qty: number) => void;
  remove: (productId: string, size: string) => void;
  clear: () => void;
  bagOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  toast: Toast | null;
  dismissToast: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "dubai-outfits-bag";

const sameLine = (item: BagItem, productId: string, size: string) => item.productId === productId && item.size === size;

/**
 * The saved bag, keeping only well-formed lines. Lines are checked against the catalogue later, once it
 * has loaded (see CartProvider), so a reload never empties the bag before the product list arrives.
 */
function readSavedBag(): BagItem[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BagItem =>
        typeof item === "object" &&
        item !== null &&
        typeof item.productId === "string" &&
        typeof item.size === "string" &&
        Number.isInteger(item.qty) &&
        item.qty > 0
    );
  } catch {
    // Storage can be unavailable (private mode) or hold something unreadable: start empty.
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>(readSavedBag);
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const { products, verified } = useCatalog();

  // Once the API has confirmed the catalogue, drop lines for pieces that are no longer sold. A fallback
  // list (slow or failed API) is no proof that a piece is gone, so the saved bag is left alone then.
  useEffect(() => {
    if (!verified) return;
    const ids = new Set(products.map((product) => product.id));
    setItems((current) => {
      const kept = current.filter((item) => ids.has(item.productId));
      return kept.length === current.length ? current : kept;
    });
  }, [products, verified]);

  // Keep the bag on this phone/computer so it survives a refresh.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage failures; the bag still works for this visit.
    }
  }, [items]);

  const addToCart = useCallback((productId: string, size: string, message: string) => {
    setItems((current) =>
      current.some((item) => sameLine(item, productId, size))
        ? current.map((item) =>
            sameLine(item, productId, size) ? { ...item, qty: Math.min(item.qty + 1, MAX_QTY) } : item
          )
        : [...current, { productId, size, qty: 1 }]
    );
    setToast({ id: Date.now(), message });
  }, []);

  const setQty = useCallback((productId: string, size: string, qty: number) => {
    setItems((current) =>
      qty <= 0
        ? current.filter((item) => !sameLine(item, productId, size))
        : current.map((item) => (sameLine(item, productId, size) ? { ...item, qty: Math.min(qty, MAX_QTY) } : item))
    );
  }, []);

  const remove = useCallback((productId: string, size: string) => {
    setItems((current) => current.filter((item) => !sameLine(item, productId, size)));
  }, []);

  const clear = useCallback(() => setItems([]), []);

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
