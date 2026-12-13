/**
 * GET /api/admin/catalog -> 200 {products, updatedAt}, always the latest save.
 * PUT /api/admin/catalog {products, baseUpdatedAt} -> 200 {products, updatedAt}
 *   400 {error:"invalid", detail}, 409 {error:"conflict", products, updatedAt} when the catalog changed
 *   since the admin loaded it (baseUpdatedAt null = "nothing was stored"),
 *   400 {error:"missing_photo", detail: product ids} when a newly used photo in this store no longer exists.
 */
import { sanitizeProducts } from "../../src/lib/catalog.js";
import { ADMIN_HEADERS, HttpError, json, readJson, requireCsrfHeader, route } from "../_lib/http.js";
import { requireSession } from "../_lib/session.js";
import { cleanupAfterSave, findMissingPhotos, readCatalogFresh, writeCatalog, type StoredCatalog } from "../_lib/store.js";

const conflict = (current: StoredCatalog | null) =>
  json(409, { error: "conflict", products: current?.products ?? null, updatedAt: current?.updatedAt ?? null });

export default route(
  {
    async GET(request) {
      requireSession(request);
      const catalog = await readCatalogFresh();
      return json(200, { products: catalog?.products ?? null, updatedAt: catalog?.updatedAt ?? null });
    },

    async PUT(request) {
      requireSession(request);
      requireCsrfHeader(request);
      const body = await readJson(request, 2 * 1024 * 1024);
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new HttpError(400, "invalid", "body must be {products, baseUpdatedAt}");
      }
      const { products: input, baseUpdatedAt } = body as { products?: unknown; baseUpdatedAt?: unknown };
      if (baseUpdatedAt !== null && typeof baseUpdatedAt !== "string") {
        throw new HttpError(400, "invalid", "baseUpdatedAt must be a string or null");
      }
      const products = sanitizeProducts(input);
      if (!products.ok) throw new HttpError(400, "invalid", products.error);

      const current = await readCatalogFresh();
      if ((current?.updatedAt ?? null) !== baseUpdatedAt) return conflict(current);

      const missing = await findMissingPhotos(products.value, current);
      if (missing.length > 0) throw new HttpError(400, "missing_photo", missing.join(", "));

      const saved = await writeCatalog(products.value, current);
      if (!saved) return conflict(await readCatalogFresh()); // another save won the race

      await cleanupAfterSave(current?.products ?? [], saved);
      return json(200, { products: saved.products, updatedAt: saved.updatedAt });
    },
  },
  ADMIN_HEADERS,
);
