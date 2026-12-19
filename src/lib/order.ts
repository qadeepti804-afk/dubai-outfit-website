import { whatsappFor } from "../data/content";
import type { Copy } from "../i18n/copy";
import type { Localized } from "../i18n/types";
import type { Product, Sale } from "./catalog";
import { WHOLESALE_MIN_QTY, type PriceMode, type UnitPrice } from "./pricing";

/** What the bag stores: which piece, which size and colour ("" when none), how many. */
export type BagItem = { productId: string; size: string; color: string; qty: number };

/** What identifies a bag line: the same piece in another size or colour is another line. */
export type LineKey = Pick<BagItem, "productId" | "size" | "color">;

export const sameLine = (a: LineKey, b: LineKey) => a.productId === b.productId && a.size === b.size && a.color === b.color;

/**
 * A bag item with its product and prices. `lineTotal` is undefined while the price is still to be
 * confirmed; `originalTotal` is only there when the flash sale lowered the price.
 */
export type BagLine = BagItem & { product: Product; unit: UnitPrice; lineTotal?: number; originalTotal?: number };

/** The price of one piece as the shop shows it now (mode and flash sale applied); see PricingContext. */
export type PriceOf = (product: Product) => UnitPrice;

/** Match bag items to the current catalogue; lines whose product no longer exists are left out. */
export function resolveBag(items: BagItem[], products: readonly Product[], priceOf: PriceOf): BagLine[] {
  return items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) return [];
    const unit = priceOf(product);
    const lineTotal = unit.price !== undefined ? unit.price * item.qty : undefined;
    const originalTotal = unit.original !== undefined ? unit.original * item.qty : undefined;
    return [{ ...item, product, unit, lineTotal, originalTotal }];
  });
}

export function bagTotal(lines: BagLine[]) {
  return {
    total: lines.reduce((sum, line) => sum + (line.lineTotal ?? 0), 0),
    hasUnpriced: lines.some((line) => line.lineTotal === undefined),
  };
}

/**
 * Wholesale orders need WHOLESALE_MIN_QTY pieces of each style (product), counted across its sizes and
 * colours. Returns, for every style below that, how many pieces are still missing.
 */
export function wholesaleShortfall(lines: readonly BagItem[]): Map<string, number> {
  const pieces = new Map<string, number>();
  for (const line of lines) pieces.set(line.productId, (pieces.get(line.productId) ?? 0) + line.qty);
  const missing = new Map<string, number>();
  for (const [productId, qty] of pieces) if (qty < WHOLESALE_MIN_QTY) missing.set(productId, WHOLESALE_MIN_QTY - qty);
  return missing;
}

/** "$450", "$1,250", "$450.50": whole pesos without decimals, otherwise always two (never "$450.5"). */
export function formatPrice(amount: number, locale: string) {
  const cents = Math.round(amount * 100); // also hides float noise such as 59.970000000000006
  const digits = cents % 100 === 0 ? 0 : 2;
  return `$${(cents / 100).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/**
 * The whole order typed out (for the WhatsApp message and the copy button), in the visitor's language:
 *   Hola, quiero hacer este pedido en Dubai Outfits:
 *   Pedido #A7K3QF
 *
 *   • Kurti Rosas de Encaje (talla M, color Maroon) × 2: $720
 *   Promoción: Venta de Posadas (-20%)
 *   Total: $720 MXN
 * Wholesale orders say so in the greeting, so the shop knows which prices the customer saw.
 */
export function orderMessage(
  lines: BagLine[],
  t: Copy,
  L: (value: Localized) => string,
  pricing: { mode: PriceMode; sale: Sale | null },
  /** The saved order's number (see lib/orderSave.ts); left out, the message has none. */
  code?: string
) {
  const wholesale = pricing.mode === "wholesale";
  const tbd = (wholesale ? t.mode.priceTbd : t.bag.priceTbd).toLowerCase();
  const { total, hasUnpriced } = bagTotal(lines);
  const rows = lines.map((line) => {
    const price = line.lineTotal !== undefined ? formatPrice(line.lineTotal, t.locale) : tbd;
    const details = t.bag.lineDetails(line.size, line.color);
    return `• ${L(line.product.name)}${details ? ` (${details})` : ""} × ${line.qty}: ${price}`;
  });

  // Only mention the sale when it actually lowered a price in this order (never in wholesale mode).
  const promo =
    pricing.sale && lines.some((line) => line.unit.discount !== undefined)
      ? [t.sale.msgPromo(L(pricing.sale.title) || t.sale.defaultTitle, pricing.sale.discount)]
      : [];

  let totalLine = `${t.bag.total}: ${formatPrice(total, t.locale)} MXN`;
  if (hasUnpriced) totalLine = total > 0 ? `${totalLine} ${t.bag.totalTbd}` : `${t.bag.total}: ${tbd}`;

  const greeting = wholesale ? t.bag.msgGreetingWholesale : t.bag.msgGreeting;
  const number = code ? [t.bag.msgOrderCode(code)] : [];
  return [greeting, ...number, "", ...rows, "", ...promo, totalLine, "", t.bag.msgClosing].join("\n");
}

/** The same order as a WhatsApp link that opens the chat with the message typed out. */
export function orderLink(
  lines: BagLine[],
  t: Copy,
  L: (value: Localized) => string,
  pricing: { mode: PriceMode; sale: Sale | null },
  code?: string
) {
  return whatsappFor(orderMessage(lines, t, L, pricing, code));
}
