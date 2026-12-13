import { whatsappFor, type Product } from "../data/content";
import type { Copy } from "../i18n/copy";
import type { Localized } from "../i18n/types";

/** What the bag stores: which piece, which size, how many. */
export type BagItem = { productId: string; size: string; qty: number };

/** A bag item with its product and line price (undefined while the price is still to be confirmed). */
export type BagLine = BagItem & { product: Product; lineTotal?: number };

export const MAX_QTY = 20;

/** Match bag items to the current catalogue; lines whose product no longer exists are left out. */
export function resolveBag(items: BagItem[], products: readonly Product[]): BagLine[] {
  return items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    if (!product) return [];
    const lineTotal = product.price !== undefined ? product.price * item.qty : undefined;
    return [{ ...item, product, lineTotal }];
  });
}

export function bagTotal(lines: BagLine[]) {
  return {
    total: lines.reduce((sum, line) => sum + (line.lineTotal ?? 0), 0),
    hasUnpriced: lines.some((line) => line.lineTotal === undefined),
  };
}

/** "$450", "$1,250", "$450.50": whole pesos without decimals, otherwise always two (never "$450.5"). */
export function formatPrice(amount: number, locale: string) {
  const cents = Math.round(amount * 100); // also hides float noise such as 59.970000000000006
  const digits = cents % 100 === 0 ? 0 : 2;
  return `$${(cents / 100).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

/**
 * The WhatsApp link with the whole order typed out, in the visitor's language:
 *   Hola, quiero hacer este pedido en Dubai Outfits:
 *   • Kurti Rosas de Encaje (talla M) × 2: $900
 *   Total: $900 MXN
 */
export function orderLink(lines: BagLine[], t: Copy, L: (value: Localized) => string) {
  const { total, hasUnpriced } = bagTotal(lines);
  const rows = lines.map((line) => {
    const price = line.lineTotal !== undefined ? formatPrice(line.lineTotal, t.locale) : t.bag.priceTbd.toLowerCase();
    const size = line.size ? ` (${t.bag.msgSize} ${line.size})` : "";
    return `• ${L(line.product.name)}${size} × ${line.qty}: ${price}`;
  });

  let totalLine = `${t.bag.total}: ${formatPrice(total, t.locale)} MXN`;
  if (hasUnpriced) totalLine = total > 0 ? `${totalLine} ${t.bag.totalTbd}` : `${t.bag.total}: ${t.bag.priceTbd.toLowerCase()}`;

  return whatsappFor([t.bag.msgGreeting, "", ...rows, "", totalLine, "", t.bag.msgClosing].join("\n"));
}
