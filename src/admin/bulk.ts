/**
 * "Agregar varios": turns pasted lines into products. One product per line:
 *
 *     Nombre, Categoría, Precio, Mayoreo, Colores
 *
 * Colours are separated by "|". Precio, Mayoreo and Colores are optional (no price = "to be confirmed").
 * Lines copied from a spreadsheet are split on tabs instead of commas; there a price may keep its thousands
 * comma ("1,250") and the colours cell may also use commas ("Rosa, Vino"). The category is matched by Spanish
 * name, English name or id; an unknown name creates a new category (sizes "required").
 *
 * In a comma-separated line a price written the Mexican way ("1,250") is split in two columns and would
 * quietly become $1 retail and $250 wholesale; such lines are flagged instead of added (see `thousandsSplit`).
 *
 * Pure functions: the sheet shows the plan as a live preview and the panel saves it.
 */
import {
  DEFAULT_SIZES,
  LIMITS,
  makeCategoryId,
  makeProductId,
  normalizeName,
  sizeRuleFor,
  type CategoryDef,
  type Product,
} from "../lib/catalog";
import { findCategoryByName, parsePrice } from "./helpers";

export type BulkProblem =
  | { kind: "name" }
  | { kind: "nameLong" }
  | { kind: "category" }
  | { kind: "categoryLong" }
  | { kind: "price" }
  | { kind: "wholesale" }
  | { kind: "colorLong" }
  | { kind: "tooManyColors" }
  | { kind: "columns" }
  /** A price looks split at its thousands comma ("1,250" → "1" and "250"). */
  | { kind: "thousands" }
  /** Wholesale above retail: almost always a price split at a comma or the two columns swapped. */
  | { kind: "wholesaleAbove" }
  /** A colour that is only a number ("980"): almost always a price that slid into the colours column. */
  | { kind: "colorNumber" }
  | { kind: "categoryLimit" }
  | { kind: "productLimit" };

export type BulkLine = {
  /** 1-based line number in the text box. */
  lineNumber: number;
  raw: string;
  name: string;
  /** The category as typed. */
  categoryText: string;
  /** The matched or newly created category; null when there is none (missing, or the line has problems). */
  category: CategoryDef | null;
  /** True when the category does not exist yet (created by this paste when the line is added). */
  newCategory: boolean;
  price?: number;
  wholesalePrice?: number;
  colors: string[];
  problems: BulkProblem[];
};

export type BulkPlan = {
  lines: BulkLine[];
  /** Lines without problems, in pasted order. */
  ready: BulkLine[];
  /** Categories this paste creates, in order of first appearance (appended after the existing ones). */
  newCategories: CategoryDef[];
};

/** Longest text the box accepts; far more than 200 products need. */
export const BULK_MAX_CHARS = 40_000;

/** Spaces collapsed, ends trimmed, control characters dropped. */
const clean = (value: string) =>
  // eslint-disable-next-line no-control-regex
  value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();

/** Lines copied from a spreadsheet are split on tabs; typed lines on commas. */
function splitFields(line: string, tabs: boolean): string[] {
  const fields = (tabs ? line.split("\t") : line.split(",")).map(clean);
  // "Kurti, Kurtis, 450,," → trailing empty columns do not count.
  while (fields.length > 0 && fields[fields.length - 1] === "") fields.pop();
  return fields;
}

/** Index of the first price column (Precio); Mayoreo follows it. */
const PRICE_COLUMN = 2;

/**
 * True when a price in a comma-separated line looks cut at its thousands comma: "1,250" arrives as "1" and
 * "250", "12,500" as "12" and "500", "125,050" as "125" and "050". Checked for Precio (followed by Mayoreo)
 * and Mayoreo (followed by Colores). A normal "450, 380" is not matched: a part of three digits only counts
 * when the next part starts with 0, which no real price does.
 */
function thousandsSplit(fields: string[]): boolean {
  for (const index of [PRICE_COLUMN, PRICE_COLUMN + 1]) {
    const head = /^\$?\s*(\d{1,3})$/.exec(fields[index] ?? "");
    const tail = fields[index + 1] ?? "";
    if (!head || !/^\d{3}(\.\d{1,2})?$/.test(tail)) continue;
    if (head[1].length <= 2 || tail.startsWith("0")) return true;
  }
  return false;
}

/** A pasted header row such as "Nombre, Categoría, Precio…" is skipped. */
function isHeader(fields: string[]): boolean {
  const first = normalizeName(fields[0] ?? "");
  const second = normalizeName(fields[1] ?? "");
  return (first === "nombre" || first === "name") && (second === "categoria" || second === "category");
}

export function planBulk(text: string, categories: readonly CategoryDef[], productCount: number): BulkPlan {
  const lines: BulkLine[] = [];
  const ready: BulkLine[] = [];
  const newCategories: CategoryDef[] = [];
  const takenCategoryIds = categories.map((c) => c.id);

  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim()) return;
    const tabs = raw.includes("\t");
    const fields = splitFields(raw, tabs);
    if (fields.length === 0) return;
    if (lines.length === 0 && isHeader(fields)) return;

    const [name = "", categoryText = "", priceText = "", wholesaleText = "", colorText = ""] = fields;
    const problems: BulkProblem[] = [];

    // A price cut at its thousands comma also adds a column; its own message says exactly what to fix.
    const thousands = !tabs && thousandsSplit(fields);
    if (thousands) problems.push({ kind: "thousands" });
    else if (fields.length > 5) problems.push({ kind: "columns" });
    if (!name) problems.push({ kind: "name" });
    else if (name.length > LIMITS.name) problems.push({ kind: "nameLong" });

    if (!categoryText) problems.push({ kind: "category" });

    const price = parsePrice(priceText);
    if (price !== undefined && Number.isNaN(price)) problems.push({ kind: "price" });
    const wholesalePrice = parsePrice(wholesaleText);
    if (wholesalePrice !== undefined && Number.isNaN(wholesalePrice)) problems.push({ kind: "wholesale" });

    if (!thousands && price !== undefined && wholesalePrice !== undefined && wholesalePrice > price) {
      problems.push({ kind: "wholesaleAbove" });
    }

    const colors: string[] = [];
    const seen = new Set<string>();
    // In a spreadsheet cell a comma cannot be a column break, so "Rosa, Vino" is two colours there.
    for (const part of colorText.split(tabs ? /[|,]/ : "|")) {
      const color = clean(part);
      const key = normalizeName(color);
      if (!color || seen.has(key)) continue;
      seen.add(key);
      colors.push(color);
    }
    if (colors.some((c) => c.length > LIMITS.color)) problems.push({ kind: "colorLong" });
    if (!thousands && colors.some((c) => /^\$?\d+([.,]\d+)?$/.test(c))) problems.push({ kind: "colorNumber" });
    if (colors.length > LIMITS.maxColors) problems.push({ kind: "tooManyColors" });

    // Existing categories first, then the ones this paste already created.
    let category = categoryText ? (findCategoryByName(categories, categoryText) ?? findCategoryByName(newCategories, categoryText)) : undefined;
    const newCategory = Boolean(categoryText) && (!category || newCategories.includes(category));

    // Before creating a category: a line that does not fit must not leave an empty new category behind.
    if (problems.length === 0 && productCount + ready.length >= LIMITS.maxProducts) {
      problems.push({ kind: "productLimit" });
    }

    if (categoryText && !category) {
      if (categoryText.length > LIMITS.categoryName) problems.push({ kind: "categoryLong" });
      else if (problems.length === 0) {
        // Only a line that will really be added creates its category.
        if (categories.length + newCategories.length >= LIMITS.maxCategories) {
          problems.push({ kind: "categoryLimit" });
        } else {
          category = {
            id: makeCategoryId(categoryText, takenCategoryIds),
            name: { es: categoryText, en: categoryText },
            sizes: "required",
          };
          takenCategoryIds.push(category.id);
          newCategories.push(category);
        }
      }
    }

    const line: BulkLine = {
      lineNumber: index + 1,
      raw,
      name,
      categoryText,
      category: category ?? null,
      newCategory,
      colors,
      problems,
    };
    if (price !== undefined && !Number.isNaN(price)) line.price = price;
    if (wholesalePrice !== undefined && !Number.isNaN(wholesalePrice)) line.wholesalePrice = wholesalePrice;
    lines.push(line);
    if (problems.length === 0) ready.push(line);
  });

  return { lines, ready, newCategories };
}

/**
 * The products for the plan's ready lines, in pasted order: no photo yet (the shop shows "photo coming
 * soon"), no description, the default sizes unless the category never has sizes.
 */
export function bulkProducts(
  plan: BulkPlan,
  categories: readonly CategoryDef[],
  takenIds: Iterable<string>,
  random: () => string
): Product[] {
  const taken = new Set(takenIds);
  const all = [...categories, ...plan.newCategories];
  return plan.ready.flatMap((line) => {
    if (!line.category) return [];
    const id = makeProductId(line.name, taken, random);
    taken.add(id);
    const product: Product = {
      id,
      name: { es: line.name, en: line.name },
      category: line.category.id,
      image: "",
      imageAlt: { es: line.name, en: line.name },
      description: { es: "", en: "" },
      // Like the form: new pieces only appear inside their category until the owner puts them on the main page.
      onHome: false,
    };
    if (line.price !== undefined) product.price = line.price;
    if (line.wholesalePrice !== undefined) product.wholesalePrice = line.wholesalePrice;
    if (sizeRuleFor(all, line.category.id) !== "none") product.sizes = [...DEFAULT_SIZES];
    if (line.colors.length > 0) product.colors = [...line.colors];
    return [product];
  });
}
