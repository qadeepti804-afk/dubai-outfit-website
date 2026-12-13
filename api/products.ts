/**
 * GET /api/products — the public product list for the shop.
 * 200 {products: Product[] | null, updatedAt: string | null}; null = nothing saved yet, the shop
 * then uses its built-in list. Cached briefly at Vercel's CDN so customer traffic rarely reaches Blob.
 * 503 {error: "unavailable"} (never cached) when the saved catalogue cannot be read: the shop then keeps
 * the last list it saw and does not treat this as "nothing saved".
 */
import { errorBody, json, route } from "./_lib/http.js";
import { readCatalogCached } from "./_lib/store.js";

// Browsers must ask every time (a browser-side stale-while-revalidate kept showing a returning visitor
// the old list for minutes). Only Vercel's CDN caches, briefly; it strips this header before the browser.
const BROWSER_CACHE = "public, max-age=0, must-revalidate";
const CDN_CACHE = "max-age=30, stale-while-revalidate=300";

export default route({
  async GET() {
    try {
      const catalog = await readCatalogCached();
      return json(200, { products: catalog?.products ?? null, updatedAt: catalog?.updatedAt ?? null }, { "Cache-Control": BROWSER_CACHE, "Vercel-CDN-Cache-Control": CDN_CACHE });
    } catch (error) {
      // Not "nothing saved": say so, and do not let the CDN keep this answer.
      console.error("[api] /api/products failed:", error instanceof Error ? error.message : error);
      return json(503, errorBody("unavailable"), { "Cache-Control": "no-store", "Retry-After": "30" });
    }
  },
});
