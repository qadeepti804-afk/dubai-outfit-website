import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { products as builtInProducts } from "../data/content";
import { sanitizeProducts, type Product } from "../lib/catalog";

type CatalogContextValue = {
  /** The products to sell: the saved catalogue, the built-in list, or (when the API fails) the last list seen. */
  products: Product[];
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
/** The last catalogue the API returned, for visits when it cannot be reached. */
const CACHE_KEY = "dubai-outfits-catalog";

type FetchResult =
  | { status: "saved"; products: Product[] }
  | { status: "none" } // 200 with products: null — nothing saved yet, the built-in list is the real one
  | { status: "failed" }; // timeout, network, 503, not JSON, invalid data

function readCachedCatalog(): Product[] | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const result = sanitizeProducts(JSON.parse(raw));
    return result.ok ? result.value : null;
  } catch {
    return null;
  }
}

function rememberCatalog(result: FetchResult) {
  try {
    if (result.status === "saved") window.localStorage.setItem(CACHE_KEY, JSON.stringify(result.products));
    else if (result.status === "none") window.localStorage.removeItem(CACHE_KEY);
  } catch {
    // Storage unavailable (private mode) or full: the cache is only a nicety.
  }
}

/** What to show when the API did not answer: the last good catalogue, else the built-in list. */
const fallbackProducts = (): Product[] => readCachedCatalog() ?? builtInProducts;

/**
 * Ask the API for the saved catalogue. Never rejects.
 *
 * The request must stay a plain `fetch("/api/products")` (mode cors, credentials same-origin, no extra
 * headers) so it reuses the <link rel="preload" as="fetch" crossorigin="anonymous"> in index.html.
 */
async function fetchCatalog(signal: AbortSignal): Promise<FetchResult> {
  try {
    const response = await fetch("/api/products", { signal });
    // A static host without the API answers with index.html or a 404; a 503 means Blob could not be read.
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.includes("application/json")) return { status: "failed" };

    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !("products" in body)) return { status: "failed" };
    const saved = (body as { products: unknown }).products;
    if (saved === null) return { status: "none" };

    const result = sanitizeProducts(saved);
    return result.ok ? { status: "saved", products: result.value } : { status: "failed" };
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
  if (result.status === "saved") return { products: result.products, ready: true, verified: true };
  if (result.status === "none") return { products: builtInProducts, ready: true, verified: true };
  return { products: fallbackProducts(), ready: true, verified: false };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<CatalogContextValue>({ products: builtInProducts, ready: false, verified: false });

  useEffect(() => {
    let active = true;
    let answered = false;
    // Slow API: show a fallback so the page is usable, but keep listening for the real answer.
    const timer = window.setTimeout(() => {
      if (active && !answered) setValue({ products: fallbackProducts(), ready: true, verified: false });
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
