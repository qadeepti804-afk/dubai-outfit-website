/**
 * Small pure helpers shared by the panel's tabs and sheets (no React here).
 */
import {
  normalizeName,
  sanitizeCategory,
  sanitizeProduct,
  sanitizeSale,
  LIMITS,
  type CategoryDef,
  type Localized,
  type Product,
  type Sale,
} from "../lib/catalog";
import type { AdminLang } from "./copy";

/** "450", "$1,250", "1.250,50" style input → number; undefined when empty; NaN when invalid. */
export function parsePrice(raw: string): number | undefined {
  let value = raw.replace(/[\s$]/g, "").replace(/mxn/i, "");
  if (!value) return undefined;
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(value)) value = value.replace(/,/g, "");
  else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) value = value.replace(/\./g, "").replace(",", ".");
  else value = value.replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return Number.NaN;
  const price = Number(value);
  return price > 0 && price <= LIMITS.maxPrice ? price : Number.NaN;
}

/** Four random lowercase letters/digits, for readable unique product ids. */
export function randomSuffix(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => (b % 36).toString(36)).join("");
}

/** Same rule as the shop: "$450" for whole pesos, "$450.50" (never "$450.5") with cents. */
export function formatMoney(price: number, locale: string): string {
  const digits = Math.round(price * 100) % 100 === 0 ? 0 : 2;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(price);
}

/** The text in the panel's language, falling back to Spanish. */
export const localText = (text: Localized, lang: AdminLang) => text[lang] || text.es;

/** A category's name in the panel's language; the bare id if the category is unknown (should not happen). */
export function categoryLabel(categories: readonly CategoryDef[], id: string, lang: AdminLang): string {
  const category = categories.find((c) => c.id === id);
  return category ? localText(category.name, lang) : id;
}

/** The category whose Spanish name, English name or id matches what the owner typed (case and accents ignored). */
export function findCategoryByName(categories: readonly CategoryDef[], typed: string): CategoryDef | undefined {
  const key = normalizeName(typed);
  if (!key) return undefined;
  return categories.find(
    (c) => normalizeName(c.name.es) === key || normalizeName(c.name.en) === key || c.id === key
  );
}

/**
 * True when another category (not `exceptId`) already uses this name in Spanish or English. Refusing both
 * keeps names unambiguous for the bulk paste, which matches a category by either name.
 */
export function categoryNameTaken(categories: readonly CategoryDef[], name: string, exceptId?: string): boolean {
  const key = normalizeName(name);
  if (!key) return false;
  return categories.some(
    (c) => c.id !== exceptId && (normalizeName(c.name.es) === key || normalizeName(c.name.en) === key)
  );
}

/** Same content, whatever the key order (the built-in list and the server write fields in different orders). */
export function sameProduct(a: Product, b: Product, categories: readonly CategoryDef[]): boolean {
  const ca = sanitizeProduct(a, categories);
  const cb = sanitizeProduct(b, categories);
  return ca.ok && cb.ok && JSON.stringify(ca.value) === JSON.stringify(cb.value);
}

export function sameCategory(a: CategoryDef, b: CategoryDef): boolean {
  const ca = sanitizeCategory(a);
  const cb = sanitizeCategory(b);
  return ca.ok && cb.ok && JSON.stringify(ca.value) === JSON.stringify(cb.value);
}

/** Same sale (both null counts as the same). */
export function sameSale(a: Sale | null, b: Sale | null): boolean {
  const ca = sanitizeSale(a);
  const cb = sanitizeSale(b);
  return ca.ok && cb.ok && JSON.stringify(ca.value) === JSON.stringify(cb.value);
}

/** The words of a search, normalised like names (case and accents ignored). */
export function searchTerms(query: string): string[] {
  return normalizeName(query).split(" ").filter(Boolean);
}

/** True when every search word appears in the product's names, its category's names or its colours. */
export function productMatches(product: Product, terms: string[], categories: readonly CategoryDef[]): boolean {
  if (terms.length === 0) return true;
  const category = categories.find((c) => c.id === product.category);
  const haystack = normalizeName(
    [product.name.es, product.name.en, category?.name.es ?? "", category?.name.en ?? "", ...(product.colors ?? [])].join(" ")
  );
  return terms.every((term) => haystack.includes(term));
}

/** Copies text, with a fallback for browsers or pages without the async clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Permission refused or not focused: try the old way below.
  }
  const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  previous?.focus({ preventScroll: true });
  return ok;
}
