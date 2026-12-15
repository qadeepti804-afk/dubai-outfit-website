/**
 * The product format shared by the shop, the admin page (admin.html) and the API (api/).
 *
 * Keep this file free of browser-, Vite- and Node-specific code: the API functions
 * import it too, so it must run anywhere.
 */

export type Localized = { es: string; en: string };

/** Category keys; the visible labels live in i18n/copy.ts (products.filters). */
export const PRODUCT_CATEGORIES = ["kurti", "dresses", "undergarments", "nightwear"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/**
 * How each category handles sizes:
 * - "required": customers must pick a size (clothing); the panel asks for at least one.
 * - "optional": sizes only if the owner ticks some (winter stoles are usually one size).
 * - "none": never sized; no size picker, and orders carry no size. (No category uses it today.)
 */
export const CATEGORY_SIZES: Record<ProductCategory, "required" | "optional" | "none"> = {
  kurti: "required",
  dresses: "required",
  undergarments: "required",
  nightwear: "optional",
};

/** Older category keys; products saved with them are read into today's categories. */
const LEGACY_CATEGORIES: Record<string, ProductCategory> = {
  "Hecho a mano": "kurti",
  Diario: "kurti",
  Fiesta: "kurti",
  Oficina: "kurti",
  stoles: "nightwear",
  tracksuit: "nightwear",
  perfume: "nightwear",
};
export type Category = "Todas" | ProductCategory;

/** Sizes the admin can offer; a product lists a subset in this order. */
export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "Unitalla"] as const;

/** What the shop offers for a product saved without sizes (older data); the panel shows the same. */
export const DEFAULT_SIZES: readonly string[] = ["M", "L", "XL"];

/**
 * The sizes customers can pick for this product. Empty means "no size" (no picker, no size in the order).
 * Clothing saved without sizes (older data) offers DEFAULT_SIZES.
 */
export function offeredSizes(product: Pick<Product, "sizes" | "category">): string[] {
  const rule = CATEGORY_SIZES[product.category] ?? "required";
  if (rule === "none") return [];
  if (product.sizes && product.sizes.length > 0) return [...product.sizes];
  return rule === "required" ? [...DEFAULT_SIZES] : [];
}

export type Product = {
  /** Stable id; the bag and WhatsApp orders refer to it. Lowercase letters, digits and dashes. */
  id: string;
  /** Built-in products only: key of the bundled photo in src/assets/products/ (see data/images.ts). */
  imageKey?: string;
  name: Localized;
  category: ProductCategory;
  /** Price in MXN. Missing means "price to be confirmed". */
  price?: number;
  sizes?: string[];
  badge?: Localized;
  /** Only shown when both are present. Products added in the admin page have none. */
  rating?: number;
  reviews?: number;
  /** Absolute https URL (Vercel Blob or another host) or a site-relative /assets/ path. */
  image: string;
  imageAlt: Localized;
  description: Localized;
};

/** What the API stores and returns. */
export type Catalog = {
  version: 1;
  /** ISO timestamp of the last save; used to refuse saves made from an outdated copy. */
  updatedAt: string;
  products: Product[];
};

export const LIMITS = {
  maxProducts: 200,
  name: 80,
  badge: 30,
  description: 600,
  alt: 200,
  maxPrice: 1_000_000,
  idLength: 64,
} as const;

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Trim, drop control characters and cap the length. */
function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
}

function cleanLocalized(value: unknown, max: number): Localized {
  const record = isRecord(value) ? value : {};
  const es = cleanText(record.es, max);
  const en = cleanText(record.en, max);
  // English falls back to Spanish so the English site never shows an empty field.
  return { es, en: en || es };
}

function isSafeImageUrl(url: string): boolean {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

/** Validate and normalise one product. Unknown fields are dropped. */
export function sanitizeProduct(input: unknown): Result<Product> {
  if (!isRecord(input)) return { ok: false, error: "product is not an object" };

  const id = cleanText(input.id, LIMITS.idLength);
  if (!ID_PATTERN.test(id)) return { ok: false, error: `invalid id "${id}"` };

  const name = cleanLocalized(input.name, LIMITS.name);
  if (!name.es) return { ok: false, error: `${id}: name is required` };

  const rawCategory = typeof input.category === "string" ? input.category : "";
  const category = (LEGACY_CATEGORIES[rawCategory] ?? rawCategory) as ProductCategory;
  if (!PRODUCT_CATEGORIES.includes(category)) return { ok: false, error: `${id}: invalid category` };

  const image = cleanText(input.image, 1000);
  if (!image || !isSafeImageUrl(image)) return { ok: false, error: `${id}: image must be an https URL` };

  const product: Product = {
    id,
    name,
    category,
    image,
    imageAlt: cleanLocalized(input.imageAlt, LIMITS.alt),
    description: cleanLocalized(input.description, LIMITS.description),
  };
  if (!product.imageAlt.es) product.imageAlt = { ...name };

  const imageKey = cleanText(input.imageKey, LIMITS.idLength);
  if (imageKey && /^[a-z0-9-]+$/.test(imageKey)) product.imageKey = imageKey;

  if (input.price !== undefined && input.price !== null && input.price !== "") {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price <= 0 || price > LIMITS.maxPrice) {
      return { ok: false, error: `${id}: invalid price` };
    }
    product.price = Math.round(price * 100) / 100;
  }

  if (Array.isArray(input.sizes) && CATEGORY_SIZES[category] !== "none") {
    const sizes = SIZE_OPTIONS.filter((size) => (input.sizes as unknown[]).includes(size));
    if (sizes.length > 0) product.sizes = [...sizes];
  }

  if (isRecord(input.badge)) {
    const badge = cleanLocalized(input.badge, LIMITS.badge);
    if (badge.es) product.badge = badge;
  }

  const rating = Number(input.rating);
  const reviews = Number(input.reviews);
  if (input.rating !== undefined && input.reviews !== undefined && rating >= 1 && rating <= 5 && Number.isInteger(reviews) && reviews >= 0) {
    product.rating = rating;
    product.reviews = reviews;
  }

  return { ok: true, value: product };
}

/** Validate a whole product list: every product valid, ids unique, size within limits. */
export function sanitizeProducts(input: unknown): Result<Product[]> {
  if (!Array.isArray(input)) return { ok: false, error: "products must be a list" };
  if (input.length > LIMITS.maxProducts) return { ok: false, error: `at most ${LIMITS.maxProducts} products` };
  const seen = new Set<string>();
  const products: Product[] = [];
  for (const item of input) {
    const result = sanitizeProduct(item);
    if (!result.ok) return result;
    if (seen.has(result.value.id)) return { ok: false, error: `duplicate id "${result.value.id}"` };
    seen.add(result.value.id);
    products.push(result.value);
  }
  return { ok: true, value: products };
}

/** A readable, unique id from the Spanish name, e.g. "kurti-flores-azules-7k2q". */
export function makeProductId(name: string, taken: Iterable<string>, random: () => string): string {
  const base =
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "") || "producto";
  const used = new Set(taken);
  let id = `${base}-${random()}`;
  while (used.has(id)) id = `${base}-${random()}`;
  return id;
}
