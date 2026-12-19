/**
 * The catalogue format shared by the shop, the admin page (admin.html) and the Worker (worker/).
 *
 * Keep this file free of browser-, Vite- and Worker-specific code: the Worker imports it too, so it
 * must run anywhere.
 *
 * A saved catalogue has three parts:
 *   - categories: the owner's own collections (name, size rule, order). The shop shows them as picture tiles.
 *   - products:   each one belongs to exactly one category (by id).
 *   - sale:       an optional flash sale (percent off retail prices, optional end time).
 */

export type Localized = { es: string; en: string };

/* ───────────────────────── Categories ───────────────────────── */

/**
 * How a category handles sizes:
 * - "required": customers must pick a size (clothing); the panel asks for at least one.
 * - "optional": sizes only if the owner ticks some (winter stoles are usually one size).
 * - "none":     never sized; no size picker, and orders carry no size.
 */
export type SizeRule = "required" | "optional" | "none";
export const SIZE_RULES: readonly SizeRule[] = ["required", "optional", "none"];

export type CategoryDef = {
  /** Stable id; products refer to it. Lowercase letters, digits and dashes. Never changes after creation. */
  id: string;
  name: Localized;
  sizes: SizeRule;
  /**
   * The category's own tile picture on the home page (uploaded in the admin, e.g. a collage of its pieces):
   * a site path (/media/products/…) or an https URL. Missing = the built-in cover, else its first product photo.
   */
  image?: string;
};

/** A category id (CategoryDef.id). Any string: categories are created by the owner. */
export type ProductCategory = string;

/** The shop filter value: every category, or one category id. */
export type Category = "Todas" | ProductCategory;

/** The four categories the shop starts with (the built-in list, and catalogues saved before categories existed). */
export const DEFAULT_CATEGORIES: readonly CategoryDef[] = [
  { id: "kurti", name: { es: "Kurtis de la India", en: "Indian Kurtis" }, sizes: "required" },
  { id: "dresses", name: { es: "Vestidos florales", en: "Floral Dresses" }, sizes: "required" },
  { id: "undergarments", name: { es: "Ropa interior", en: "Undergarments" }, sizes: "required" },
  { id: "nightwear", name: { es: "Pijamas e invierno", en: "Night Suits & Winter" }, sizes: "optional" },
];

/** Older category keys; a product saved with one moves to the target category when that category exists. */
const LEGACY_CATEGORIES: Record<string, string> = {
  "Hecho a mano": "kurti",
  Diario: "kurti",
  Fiesta: "kurti",
  Oficina: "kurti",
  stoles: "nightwear",
  tracksuit: "nightwear",
  perfume: "nightwear",
};

/** The category with this id, if it exists. */
export function findCategory(categories: readonly CategoryDef[], id: string): CategoryDef | undefined {
  return categories.find((category) => category.id === id);
}

/** The size rule for a category id; an unknown id is treated as clothing ("required"). */
export function sizeRuleFor(categories: readonly CategoryDef[], id: string): SizeRule {
  return findCategory(categories, id)?.sizes ?? "required";
}

/** A fresh, mutable copy of a category list (e.g. DEFAULT_CATEGORIES). */
export function cloneCategories(list: readonly CategoryDef[]): CategoryDef[] {
  return list.map((category) => ({ ...category, name: { ...category.name } }));
}

/** Whether a product shows in the home page's first view ("Destacados"); otherwise it is only inside its category. */
export function onHomePage(product: Pick<Product, "onHome">): boolean {
  return product.onHome !== false;
}

/* ───────────────────────── Products ───────────────────────── */

/** Sizes the admin can offer; a product lists a subset in this order. */
export const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL", "Unitalla"] as const;

/** What the shop offers for a product saved without sizes (older data); the panel shows the same. */
export const DEFAULT_SIZES: readonly string[] = ["M", "L", "XL"];

export type Product = {
  /** Stable id; the bag and WhatsApp orders refer to it. Lowercase letters, digits and dashes. */
  id: string;
  /** Built-in products only: key of the bundled photo in src/assets/products/ (see data/images.ts). */
  imageKey?: string;
  name: Localized;
  /** A CategoryDef.id from the same catalogue. */
  category: ProductCategory;
  /** Retail price in MXN. Missing means "price to be confirmed". */
  price?: number;
  /** Wholesale price per piece in MXN (shown in the shop's wholesale mode). Missing means "ask on WhatsApp". */
  wholesalePrice?: number;
  sizes?: string[];
  /** Colour names as the owner types them ("Maroon", "Azul cielo"); the customer picks one. */
  colors?: string[];
  badge?: Localized;
  /** Only shown when both are present. Products added in the admin page have none. */
  rating?: number;
  reviews?: number;
  /**
   * Site-relative path (/media/products/…, /assets/…) or an absolute https URL.
   * Empty string = no photo yet (e.g. pasted in bulk); the shop shows a "photo coming soon" frame.
   */
  image: string;
  imageAlt: Localized;
  description: Localized;
  /**
   * false = only inside its category, not in the home page's first view. The owner picks what the home page
   * shows; products added in the admin since 2026-12-18 start as false. Missing (older products) = shown.
   */
  onHome?: boolean;
};

/**
 * The sizes customers can pick for this product. Empty means "no size" (no picker, no size in the order).
 * Clothing saved without sizes (older data) offers DEFAULT_SIZES.
 */
export function offeredSizes(product: Pick<Product, "sizes" | "category">, categories: readonly CategoryDef[]): string[] {
  const rule = sizeRuleFor(categories, product.category);
  if (rule === "none") return [];
  if (product.sizes && product.sizes.length > 0) return [...product.sizes];
  return rule === "required" ? [...DEFAULT_SIZES] : [];
}

/**
 * Badges the shop no longer uses, by their Spanish text (lowercase): since 2026-12-19 the owner says
 * "hand embroidered" instead of "handmade". Older products show the new badge, and the admin page saves it.
 */
const RENAMED_BADGES = new Map<string, Localized>([["hecho a mano", { es: "Bordado a mano", en: "Hand embroidered" }]]);

function renamedBadge(badge: Localized): Localized {
  const renamed = RENAMED_BADGES.get(badge.es.trim().toLowerCase());
  return renamed ? { ...renamed } : badge;
}

/* ───────────────────────── Flash sale ───────────────────────── */

export type Sale = {
  /** The owner's on/off switch. A sale past endsAt is over even while this is still true. */
  active: boolean;
  /** Banner text, e.g. "Venta de Posadas". May be empty (the shop then shows a generic "Flash sale"). */
  title: Localized;
  /** Whole percent off retail prices, 1–90. */
  discount: number;
  /** ISO time when the sale ends; missing = until the owner switches it off. */
  endsAt?: string;
};

/* ───────────────────────── Whole catalogue ───────────────────────── */

/** Everything the owner edits, as the API returns it and the shop shows it. */
export type CatalogData = {
  products: Product[];
  categories: CategoryDef[];
  sale: Sale | null;
};

/** What the Worker stores in R2. Version 1 (before 2026-12-16) had only products. */
export type Catalog = CatalogData & {
  version: 2;
  /** ISO timestamp of the last save; used to refuse saves made from an outdated copy. */
  updatedAt: string;
};

export const LIMITS = {
  maxProducts: 200,
  maxCategories: 24,
  maxColors: 12,
  name: 80,
  categoryName: 40,
  color: 30,
  badge: 30,
  description: 600,
  alt: 200,
  saleTitle: 80,
  maxPrice: 1_000_000,
  idLength: 64,
  minDiscount: 1,
  maxDiscount: 90,
} as const;

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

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

/** A positive price rounded to cents, or undefined when absent. */
function cleanPrice(value: unknown): Result<number | undefined> {
  if (value === undefined || value === null || value === "") return { ok: true, value: undefined };
  const price = Number(value);
  if (!Number.isFinite(price) || price <= 0 || price > LIMITS.maxPrice) return { ok: false, error: "invalid price" };
  return { ok: true, value: Math.round(price * 100) / 100 };
}

/* ── categories ── */

/** Validate one category. An unknown size rule becomes "required". */
export function sanitizeCategory(input: unknown): Result<CategoryDef> {
  if (!isRecord(input)) return { ok: false, error: "category is not an object" };
  const id = cleanText(input.id, LIMITS.idLength);
  if (!ID_PATTERN.test(id)) return { ok: false, error: `invalid category id "${id}"` };
  const name = cleanLocalized(input.name, LIMITS.categoryName);
  if (!name.es) return { ok: false, error: `category ${id}: name is required` };
  const sizes = SIZE_RULES.includes(input.sizes as SizeRule) ? (input.sizes as SizeRule) : "required";
  const category: CategoryDef = { id, name, sizes };
  const image = cleanText(input.image, 1000);
  if (image) {
    if (!isSafeImageUrl(image)) return { ok: false, error: `category ${id}: image must be a site path or an https URL` };
    category.image = image;
  }
  return { ok: true, value: category };
}

/** Validate the category list: 1 to maxCategories, unique ids, unique Spanish names (ignoring case and accents). */
export function sanitizeCategories(input: unknown): Result<CategoryDef[]> {
  if (!Array.isArray(input)) return { ok: false, error: "categories must be a list" };
  if (input.length === 0) return { ok: false, error: "at least one category is required" };
  if (input.length > LIMITS.maxCategories) return { ok: false, error: `at most ${LIMITS.maxCategories} categories` };
  const ids = new Set<string>();
  const names = new Set<string>();
  const categories: CategoryDef[] = [];
  for (const item of input) {
    const result = sanitizeCategory(item);
    if (!result.ok) return result;
    const key = normalizeName(result.value.name.es);
    if (ids.has(result.value.id)) return { ok: false, error: `duplicate category id "${result.value.id}"` };
    if (names.has(key)) return { ok: false, error: `duplicate category name "${result.value.name.es}"` };
    ids.add(result.value.id);
    names.add(key);
    categories.push(result.value);
  }
  return { ok: true, value: categories };
}

/* ── products ── */

/**
 * Validate and normalise one product against the catalogue's categories. Unknown fields are dropped.
 * A legacy category key is moved to its new category when that category exists.
 */
export function sanitizeProduct(input: unknown, categories: readonly CategoryDef[] = DEFAULT_CATEGORIES): Result<Product> {
  if (!isRecord(input)) return { ok: false, error: "product is not an object" };

  const id = cleanText(input.id, LIMITS.idLength);
  if (!ID_PATTERN.test(id)) return { ok: false, error: `invalid id "${id}"` };

  const name = cleanLocalized(input.name, LIMITS.name);
  if (!name.es) return { ok: false, error: `${id}: name is required` };

  const rawCategory = typeof input.category === "string" ? input.category : "";
  let category = rawCategory;
  if (!findCategory(categories, category)) {
    const legacy = LEGACY_CATEGORIES[rawCategory];
    if (legacy && findCategory(categories, legacy)) category = legacy;
    else return { ok: false, error: `${id}: unknown category "${rawCategory}"` };
  }
  const rule = sizeRuleFor(categories, category);

  const image = cleanText(input.image, 1000);
  if (image && !isSafeImageUrl(image)) return { ok: false, error: `${id}: image must be a site path or an https URL` };

  const product: Product = {
    id,
    name,
    category,
    image,
    imageAlt: cleanLocalized(input.imageAlt, LIMITS.alt),
    description: cleanLocalized(input.description, LIMITS.description),
  };
  if (!product.imageAlt.es) product.imageAlt = { ...name };

  if (input.onHome === false) product.onHome = false;

  const imageKey = cleanText(input.imageKey, LIMITS.idLength);
  if (imageKey && /^[a-z0-9-]+$/.test(imageKey)) product.imageKey = imageKey;

  const price = cleanPrice(input.price);
  if (!price.ok) return { ok: false, error: `${id}: invalid price` };
  if (price.value !== undefined) product.price = price.value;

  const wholesale = cleanPrice(input.wholesalePrice);
  if (!wholesale.ok) return { ok: false, error: `${id}: invalid wholesale price` };
  if (wholesale.value !== undefined) product.wholesalePrice = wholesale.value;

  if (Array.isArray(input.sizes) && rule !== "none") {
    const sizes = SIZE_OPTIONS.filter((size) => (input.sizes as unknown[]).includes(size));
    if (sizes.length > 0) product.sizes = [...sizes];
  }

  if (Array.isArray(input.colors)) {
    const seen = new Set<string>();
    const colors: string[] = [];
    for (const raw of input.colors) {
      const color = cleanText(raw, LIMITS.color);
      const key = normalizeName(color);
      if (!color || seen.has(key)) continue;
      seen.add(key);
      colors.push(color);
      if (colors.length === LIMITS.maxColors) break;
    }
    if (colors.length > 0) product.colors = colors;
  }

  if (isRecord(input.badge)) {
    const badge = cleanLocalized(input.badge, LIMITS.badge);
    if (badge.es) product.badge = renamedBadge(badge);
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
export function sanitizeProducts(input: unknown, categories: readonly CategoryDef[] = DEFAULT_CATEGORIES): Result<Product[]> {
  if (!Array.isArray(input)) return { ok: false, error: "products must be a list" };
  if (input.length > LIMITS.maxProducts) return { ok: false, error: `at most ${LIMITS.maxProducts} products` };
  const seen = new Set<string>();
  const products: Product[] = [];
  for (const item of input) {
    const result = sanitizeProduct(item, categories);
    if (!result.ok) return result;
    if (seen.has(result.value.id)) return { ok: false, error: `duplicate id "${result.value.id}"` };
    seen.add(result.value.id);
    products.push(result.value);
  }
  return { ok: true, value: products };
}

/* ── sale ── */

/** Validate the flash sale. null/undefined = no sale. */
export function sanitizeSale(input: unknown): Result<Sale | null> {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (!isRecord(input)) return { ok: false, error: "sale is not an object" };
  const discount = Number(input.discount);
  if (!Number.isInteger(discount) || discount < LIMITS.minDiscount || discount > LIMITS.maxDiscount) {
    return { ok: false, error: `sale discount must be a whole number from ${LIMITS.minDiscount} to ${LIMITS.maxDiscount}` };
  }
  const sale: Sale = {
    active: input.active === true,
    title: cleanLocalized(input.title, LIMITS.saleTitle),
    discount,
  };
  if (input.endsAt !== undefined && input.endsAt !== null && input.endsAt !== "") {
    const time = typeof input.endsAt === "string" ? Date.parse(input.endsAt) : Number.NaN;
    if (!Number.isFinite(time)) return { ok: false, error: "sale endsAt must be an ISO date" };
    sale.endsAt = new Date(time).toISOString();
  }
  return { ok: true, value: sale };
}

/* ── everything ── */

/**
 * Validate a whole catalogue. Missing categories (catalogues saved before categories existed) mean
 * DEFAULT_CATEGORIES; a missing sale means no sale.
 */
export function sanitizeCatalogData(input: { products: unknown; categories?: unknown; sale?: unknown }): Result<CatalogData> {
  const categories: Result<CategoryDef[]> =
    input.categories === undefined || input.categories === null
      ? { ok: true, value: cloneCategories(DEFAULT_CATEGORIES) }
      : sanitizeCategories(input.categories);
  if (!categories.ok) return categories;
  const products = sanitizeProducts(input.products, categories.value);
  if (!products.ok) return products;
  const sale = sanitizeSale(input.sale);
  if (!sale.ok) return sale;
  return { ok: true, value: { products: products.value, categories: categories.value, sale: sale.value } };
}

/* ───────────────────────── Ids and names ───────────────────────── */

/** Lowercase, accents removed, spaces collapsed: for comparing names typed by people. */
export function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function slug(name: string, fallback: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/g, "") || fallback
  );
}

/** A readable, unique id from the Spanish name, e.g. "kurti-flores-azules-7k2q". */
export function makeProductId(name: string, taken: Iterable<string>, random: () => string): string {
  const base = slug(name, "producto");
  const used = new Set(taken);
  let id = `${base}-${random()}`;
  while (used.has(id)) id = `${base}-${random()}`;
  return id;
}

/** A readable, unique category id from the Spanish name, e.g. "leggings" or "leggings-2". */
export function makeCategoryId(name: string, taken: Iterable<string>): string {
  const base = slug(name, "categoria");
  const used = new Set(taken);
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
