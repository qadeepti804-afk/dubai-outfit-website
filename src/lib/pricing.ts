/**
 * Prices as the customer sees them: retail or wholesale mode, and the flash sale.
 * Pure functions (no React, no browser APIs) so the shop and the admin preview agree.
 *
 * Rules:
 * - Retail mode shows product.price; wholesale mode shows product.wholesalePrice (per piece).
 *   A missing price means "price to be confirmed" (asked on WhatsApp).
 * - The flash sale takes `discount`% off RETAIL prices only, rounded to whole pesos (never below $1).
 *   Wholesale prices are already discounted and never get the sale.
 * - Wholesale orders need at least WHOLESALE_MIN_QTY pieces of each style (product), across its sizes and colours.
 */
import type { Product, Sale } from "./catalog";

export type PriceMode = "retail" | "wholesale";

/** Minimum pieces per style (product) for wholesale prices. */
export const WHOLESALE_MIN_QTY = 6;
/** Most pieces of one bag line. */
export const MAX_QTY = { retail: 20, wholesale: 500 } as const;

/** True while the sale is switched on, has a discount and has not ended. */
export function saleIsLive(sale: Sale | null | undefined, now: number): sale is Sale {
  if (!sale || !sale.active || sale.discount <= 0) return false;
  if (sale.endsAt && Date.parse(sale.endsAt) <= now) return false;
  return true;
}

export type UnitPrice = {
  /** What one piece costs now; undefined = to be confirmed. */
  price?: number;
  /** The price before the sale, only when the sale lowered it. */
  original?: number;
  /** The sale percent applied, only when the sale lowered it. */
  discount?: number;
};

/** The price of one piece of `product` in `mode`, with the sale applied when it is live. */
export function unitPrice(product: Pick<Product, "price" | "wholesalePrice">, mode: PriceMode, sale: Sale | null | undefined, now: number): UnitPrice {
  if (mode === "wholesale") return { price: product.wholesalePrice };
  const base = product.price;
  if (base === undefined || !saleIsLive(sale, now)) return { price: base };
  const discounted = Math.max(1, Math.round(base * (1 - sale.discount / 100)));
  return discounted < base ? { price: discounted, original: base, discount: sale.discount } : { price: base };
}

/** Milliseconds left in a live sale with an end time; null when it has no end time or is not live. */
export function saleTimeLeft(sale: Sale | null | undefined, now: number): number | null {
  if (!saleIsLive(sale, now) || !sale.endsAt) return null;
  return Math.max(0, Date.parse(sale.endsAt) - now);
}

/** { days, hours, minutes, seconds } for a countdown. */
export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
