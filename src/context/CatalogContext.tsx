import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { products as builtInProducts } from "../data/content";
import {
  cloneCategories,
  DEFAULT_CATEGORIES,
  sanitizeCatalogData,
  type CatalogData,
  type CategoryDef,
  type Product,
  type Sale,
} from "../lib/catalog";

type CatalogContextValue = {
  /** The products to sell: the saved catalogue, the built-in list, or (when the API fails) the last list seen. */
  products: Product[];
  /** The owner's collections, in shop order (the category tiles). Built-in: DEFAULT_CATEGORIES. */
  categories: CategoryDef[];
  /** The flash sale as saved (it may be switched off or over: check with saleIsLive, or use PricingContext). */
  sale: Sale | null;
  /** False until we have a list to show (at most ~4 s). */
  ready: boolean;
  /**
   * True only when the API answered for sure (a saved catalogue, or "nothing saved yet"). A fallback list
   * after a timeout or error is not verified, so the bag must not drop lines that are missing from it.
   */
  verified: boolean;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

/** Show a fallback list after this long; a later answer from the API still replaces it. */
const TIMEOUT_MS = 4000;
/** Stop waiting for the API altogether after this long. */
const GIVE_UP_MS = 20000;
/** The last catalogue the API returned ({products, categories, sale}), for visits when it cannot be reached. */
const CACHE_KEY = "dubai-outfits-catalog-v2";
/** The cache before categories and the sale existed (products only). Removed, never read. */
const OLD_CACHE_KEY = "dubai-outfits-catalog";

/** What the shop sells when nothing is saved yet. One object, so it never changes identity. */
const BUILT_IN: CatalogData = {
  products: builtInProducts,
  categories: cloneCategories(DEFAULT_CATEGORIES),
  sale: null,
};

type FetchResult =
  | { status: "saved"; catalog: CatalogData }
  | { status: "none" } // 200 with products: null — nothing saved yet, the built-in list is the real one
  | { status: "failed" }; // timeout, network, 503, not JSON, invalid data

function readCachedCatalog(): CatalogData | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { products, categories, sale } = parsed as { products?: unknown; categories?: unknown; sale?: unknown };
    const result = sanitizeCatalogData({ products, categories, sale });
    return result.ok ? result.value : null;
  } catch {
    return null;
  }
}

function rememberCatalog(result: FetchResult) {
  try {
    window.localStorage.removeItem(OLD_CACHE_KEY);
    if (result.status === "saved") window.localStorage.setItem(CACHE_KEY, JSON.stringify(result.catalog));
    else if (result.status === "none") window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // Storage unavailable (private mode) or full: the cache is only a nicety.
  }
}

/** What to show when the API did not answer: the last good catalogue, else the built-in list. */
const fallbackCatalog = (): CatalogData => readCachedCatalog() ?? BUILT_IN;

/**
 * Ask the API for the saved catalogue. Never rejects.
 *
 * The request must stay a plain `fetch("/api/products")` (mode cors, credentials same-origin, no extra
 * headers) so it reuses the <link rel="preload" as="fetch" crossorigin="anonymous"> in index.html.
 */
async function fetchCatalog(signal: AbortSignal): Promise<FetchResult> {
  try {
    const response = await fetch("/api/products", { signal });
    // A static host without the API answers with index.html or a 404; a 503 means storage could not be read.
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.includes("application/json")) return { status: "failed" };

    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !("products" in body)) return { status: "failed" };
    const { products, categories, sale } = body as { products: unknown; categories?: unknown; sale?: unknown };
    if (products === null) return { status: "none" };

    // A catalogue saved before categories existed comes without them: sanitizeCatalogData uses the defaults.
    const result = sanitizeCatalogData({ products, categories, sale });
    return result.ok ? { status: "saved", catalog: result.value } : { status: "failed" };
  } catch {
    // Offline, aborted, or not JSON.
    return { status: "failed" };
  }
}

let pending: Promise<FetchResult> | null = null;

/** One request per page load, shared by every mount (StrictMode mounts effects twice in development). */
function loadCatalog(): Promise<FetchResult> {
  if (!pending) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), GIVE_UP_MS);
    pending = fetchCatalog(controller.signal).then((result) => {
      window.clearTimeout(timer);
      rememberCatalog(result);
      return result;
    });
  }
  return pending;
}

function toValue(result: FetchResult): CatalogContextValue {
  if (result.status === "saved") return { ...result.catalog, ready: true, verified: true };
  if (result.status === "none") return { ...BUILT_IN, ready: true, verified: true };
  return { ...fallbackCatalog(), ready: true, verified: false };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<CatalogContextValue>({ ...BUILT_IN, ready: false, verified: false });

  useEffect(() => {
    let active = true;
    let answered = false;
    // Slow API: show a fallback so the page is usable, but keep listening for the real answer.
    const timer = window.setTimeout(() => {
      if (active && !answered) setValue({ ...fallbackCatalog(), ready: true, verified: false });
    }, TIMEOUT_MS);
    void loadCatalog().then((result) => {
      answered = true;
      window.clearTimeout(timer);
      if (!active) return;
      // A late failure must not replace a fallback that is already showing with a different one.
      setValue((current) => (result.status === "failed" && current.ready ? current : toValue(result)));
    });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within a CatalogProvider");
  return ctx;
}
