/**
 * The shop's Cloudflare Worker. Static files (the shop and /admin) are served by Workers Static
 * Assets without running this code; it only runs for /api/* and /media/* (see cloudflare.config.ts).
 *
 * Routes (the former Vercel functions in api/, plus categories and the flash sale since 2026-12-16):
 *   GET  /api/products        public catalog {products, categories, sale, updatedAt}, all four null when
 *                             nothing is saved yet; sale is null while the owner has it switched off (a
 *                             planned promotion stays private); 503 when the saved catalog cannot be read
 *   POST /api/admin/login     {password} -> 204 + session cookie, 401 wrong_password
 *   POST /api/admin/logout    -> 204, clears the cookie (403 without the CSRF header)
 *   GET  /api/admin/session   -> 204 / 401
 *   GET  /api/admin/catalog   -> {products, categories, sale, updatedAt} (same body), always the latest save
 *   PUT  /api/admin/catalog   {products, categories?, sale?, baseUpdatedAt, schema?} -> {products, categories, sale, updatedAt}
 *                             categories / sale left out keep the stored ones; sale: null ends the sale.
 *                             Without categories (an admin page opened before they existed) a product also
 *                             keeps its stored colors / wholesalePrice when the request leaves them out.
 *                             400 invalid / missing_photo; 409 {error: "conflict", products, categories, sale,
 *                             updatedAt} = what is stored now (nulls when nothing is)
 *   POST /api/admin/upload    raw WebP/JPEG/PNG bytes (max 4 MB) -> {url}
 *   GET  /media/products/...  product photos from R2
 *
 * Orders (D1, since 2026-12-19; see worker/orders.ts):
 *   POST /api/orders                 {code, mode, items: [{productId, size, color, qty}]} -> 201 created / 200 exists;
 *                                    400 invalid, 429 too_many_orders, 503 when there is no saved catalogue
 *   GET  /api/admin/orders           ?status=&before= -> {orders, counts, nextBefore}
 *   POST /api/admin/orders/status    {code, status} -> 204
 *   POST /api/admin/orders/delete    {code} -> 204
 */
import { sanitizeCatalogData, type CategoryDef, type Product } from "../src/lib/catalog";
import { ADMIN_HEADERS, errorBody, HttpError, json, readBody, readJson, requireCsrfHeader, sleep, withHeaders } from "./http";
import { createOrder, deleteOrder, listOrders, setOrderStatus } from "./orders";
import { clearedSessionCookie, hasValidSession, passwordMatches, requireSession, sessionCookie } from "./session";
import {
  cleanupAfterSave,
  findMissingPhotos,
  IMAGE_MIME_TYPES,
  readCatalog,
  servePhoto,
  sniffImage,
  storePhoto,
  writeCatalog,
  type StoredCatalog,
} from "./store";

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

type Handler = (request: Request, env: Env, ctx: ExecutionContext) => Promise<Response> | Response;
type Routes = Record<string, Partial<Record<"GET" | "POST" | "PUT", Handler>>>;

/** The catalog as every route returns it; all four fields null when nothing has been saved yet. */
const catalogBody = (catalog: StoredCatalog | null) => ({
  products: catalog?.products ?? null,
  categories: catalog?.categories ?? null,
  sale: catalog?.sale ?? null,
  updatedAt: catalog?.updatedAt ?? null,
});

const conflict = (current: StoredCatalog | null) => json(409, { error: "conflict", ...catalogBody(current) });

/**
 * Product fields added on 2026-12-16. An admin page loaded before then runs the old sanitizer on the
 * whole list before every save, which drops these, so their absence in its request never means
 * "the owner removed them".
 */
const FIELDS_UNKNOWN_TO_OLD_PAGES = ["colors", "wholesalePrice"] as const;

/**
 * Added on 2026-12-18: the product's home-page switch and the category picture. The admin page sends
 * schema: 3 since then; a save without it comes from a page opened before, which drops these fields.
 */
const CURRENT_SCHEMA = 3;
const PRODUCT_FIELDS_SINCE_SCHEMA_3 = ["onHome"] as const;
const CATEGORY_FIELDS_SINCE_SCHEMA_3 = ["image"] as const;

/**
 * For a save from an old admin page: give each product the colours and wholesale price stored for the
 * same id when the request leaves them out. Without this, any edit, reorder or delete from a tab kept
 * open across the deploy would silently wipe them from every product. Runs on the raw request, before
 * validation, so only a field that is really absent is filled in.
 */
function keepFieldsUnknownToOldPages<T extends { id: string }>(items: unknown, stored: readonly T[], fields: readonly (keyof T & string)[]): unknown {
  if (!Array.isArray(items) || stored.length === 0) return items;
  const storedById = new Map(stored.map((item) => [item.id, item]));
  return items.map((item: unknown) => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) return item;
    const record = item as Record<string, unknown>;
    const before = typeof record.id === "string" ? storedById.get(record.id) : undefined;
    if (!before) return item; // a new item: nothing stored to keep
    const merged: Record<string, unknown> = { ...record };
    for (const field of fields) {
      if (merged[field] === undefined && before[field] !== undefined) merged[field] = before[field];
    }
    return merged;
  });
}

const adminRoutes: Routes = {
  "/api/admin/login": {
    async POST(request, env) {
      requireCsrfHeader(request);
      const body = await readJson(request, 4 * 1024);
      const password = typeof body === "object" && body !== null ? (body as { password?: unknown }).password : undefined;
      if (!(await passwordMatches(env, password))) {
        await sleep(700); // slows down guessing
        throw new HttpError(401, "wrong_password");
      }
      return new Response(null, { status: 204, headers: { "Set-Cookie": await sessionCookie(env, request) } });
    },
  },

  "/api/admin/logout": {
    async POST(request, env) {
      // First, before any Set-Cookie is built: a request without the header changes nothing.
      requireCsrfHeader(request);
      const headers = { "Set-Cookie": clearedSessionCookie(request) };
      if (!(await hasValidSession(env, request))) return json(401, errorBody("unauthorized"), headers);
      return new Response(null, { status: 204, headers });
    },
  },

  "/api/admin/session": {
    async GET(request, env) {
      await requireSession(env, request);
      return new Response(null, { status: 204 });
    },
  },

  "/api/admin/catalog": {
    async GET(request, env) {
      await requireSession(env, request);
      return json(200, catalogBody(await readCatalog(env.BUCKET)));
    },

    async PUT(request, env, ctx) {
      await requireSession(env, request);
      requireCsrfHeader(request);
      const body = await readJson(request, 2 * 1024 * 1024);
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new HttpError(400, "invalid", "body must be {products, categories?, sale?, baseUpdatedAt}");
      }
      const { products, categories, sale, baseUpdatedAt, schema } = body as {
        products?: unknown;
        categories?: unknown;
        sale?: unknown;
        baseUpdatedAt?: unknown;
        schema?: unknown;
      };
      if (baseUpdatedAt !== null && typeof baseUpdatedAt !== "string") {
        throw new HttpError(400, "invalid", "baseUpdatedAt must be a string or null");
      }

      // Read first: a field the request leaves out keeps what is stored (an admin page still open from
      // before categories existed sends products only, and must not wipe the owner's categories or sale).
      // Categories cannot be cleared, so null counts as left out (none stored -> DEFAULT_CATEGORIES);
      // an explicit sale: null ends the sale.
      const current = await readCatalog(env.BUCKET);
      // Today's admin page always sends categories, so a save without them comes from a page opened
      // before the deploy, which also strips colours and wholesale prices it does not know about.
      const fromOldPage = categories === undefined || categories === null;
      // A page from before 2026-12-18 (no schema) also drops the home-page switch and category pictures.
      const beforeSchema3 = !(typeof schema === "number" && schema >= CURRENT_SCHEMA);
      const productFields = [
        ...(fromOldPage ? FIELDS_UNKNOWN_TO_OLD_PAGES : []),
        ...(beforeSchema3 ? PRODUCT_FIELDS_SINCE_SCHEMA_3 : []),
      ];
      const catalog = sanitizeCatalogData({
        products: productFields.length > 0 ? keepFieldsUnknownToOldPages<Product>(products, current?.products ?? [], productFields) : products,
        categories:
          beforeSchema3 && !fromOldPage
            ? keepFieldsUnknownToOldPages<CategoryDef>(categories, current?.categories ?? [], [...CATEGORY_FIELDS_SINCE_SCHEMA_3])
            : (categories ?? current?.categories),
        sale: sale === undefined ? (current?.sale ?? null) : sale,
      });
      if (!catalog.ok) throw new HttpError(400, "invalid", catalog.error);

      if ((current?.updatedAt ?? null) !== baseUpdatedAt) return conflict(current);

      const missing = await findMissingPhotos(env.BUCKET, catalog.value.products, current, catalog.value.categories);
      if (missing.length > 0) throw new HttpError(400, "missing_photo", missing.join(", "));

      const saved = await writeCatalog(env.BUCKET, catalog.value, current);
      if (!saved) return conflict(await readCatalog(env.BUCKET)); // another save won the race

      // Photo cleanup runs after the response is sent.
      ctx.waitUntil(cleanupAfterSave(env.BUCKET, { products: current?.products ?? [], categories: current?.categories ?? [] }, saved));
      return json(200, catalogBody(saved));
    },
  },

  "/api/admin/orders": {
    async GET(request, env) {
      await requireSession(env, request);
      return json(200, await listOrders(env.DB, new URL(request.url).searchParams));
    },
  },

  "/api/admin/orders/status": {
    async POST(request, env) {
      await requireSession(env, request);
      requireCsrfHeader(request);
      await setOrderStatus(env.DB, await readJson(request, 4 * 1024));
      return new Response(null, { status: 204 });
    },
  },

  "/api/admin/orders/delete": {
    async POST(request, env) {
      await requireSession(env, request);
      requireCsrfHeader(request);
      await deleteOrder(env.DB, await readJson(request, 4 * 1024));
      return new Response(null, { status: 204 });
    },
  },

  "/api/admin/upload": {
    async POST(request, env) {
      await requireSession(env, request);
      requireCsrfHeader(request);
      const declared = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!IMAGE_MIME_TYPES.includes(declared)) throw new HttpError(415, "unsupported_type", "send a WebP, JPEG or PNG image");
      const bytes = await readBody(request, MAX_UPLOAD_BYTES);
      if (bytes.byteLength === 0) throw new HttpError(400, "empty");
      // Trust the file signature, not the header: the stored type is what the bytes really are.
      const type = sniffImage(bytes);
      if (!type) throw new HttpError(415, "unsupported_type", "the file is not a WebP, JPEG or PNG image");
      return json(200, { url: await storePhoto(env.BUCKET, bytes, type) });
    },
  },
};

async function productsRoute(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return json(405, errorBody("method_not_allowed"), { Allow: "GET" });
  }
  try {
    const catalog = await readCatalog(env.BUCKET);
    // A sale the owner has switched off may be a promotion being prepared (title, %, end time): keep it
    // private until it goes live. One that is on but past endsAt can stay; the shop's saleIsLive hides it.
    // The admin routes return the full sale, which the Promoción tab needs for editing.
    const body = { ...catalogBody(catalog), sale: catalog?.sale?.active ? catalog.sale : null };
    // Browsers must ask every time, so a save shows up on the next visit.
    return json(200, body, { "Cache-Control": "public, max-age=0, must-revalidate" });
  } catch (error) {
    // Not "nothing saved": say so, so the shop keeps the last list it saw.
    console.error("[api] /api/products failed:", error instanceof Error ? error.message : error);
    return json(503, errorBody("unavailable"), { "Cache-Control": "no-store", "Retry-After": "30" });
  }
}

/** POST /api/orders: the shop saves an order when the customer sends or copies it (see worker/orders.ts). */
async function ordersRoute(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json(405, errorBody("method_not_allowed"), { Allow: "POST" });
  try {
    // JSON only: a plain cross-site form cannot send it, and fetch from another site needs CORS, which this route never allows.
    if ((request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== "application/json") {
      throw new HttpError(415, "unsupported_type");
    }
    const body = await readJson(request, 16 * 1024);
    const catalog = await readCatalog(env.BUCKET);
    if (!catalog) throw new HttpError(503, "unavailable", "no saved catalogue");
    const result = await createOrder(env.DB, body, catalog, Date.now());
    return json(result === "created" ? 201 : 200, { ok: true }, { "Cache-Control": "no-store" });
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, errorBody(error.code, error.detail), { "Cache-Control": "no-store" });
    console.error("[api] /api/orders failed:", error instanceof Error ? error.message : error);
    return json(500, errorBody("server_error"), { "Cache-Control": "no-store" });
  }
}

async function adminRoute(request: Request, env: Env, ctx: ExecutionContext, pathname: string): Promise<Response> {
  const route = adminRoutes[pathname];
  if (!route) return json(404, errorBody("not_found"));
  const handler = route[request.method as "GET" | "POST" | "PUT"];
  if (!handler) return json(405, errorBody("method_not_allowed"), { Allow: Object.keys(route).join(", ") });
  try {
    return await handler(request, env, ctx);
  } catch (error) {
    if (error instanceof HttpError) return json(error.status, errorBody(error.code, error.detail));
    console.error("[api] unexpected error:", error instanceof Error ? error.message : error);
    return json(500, errorBody("server_error"));
  }
}

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/products") return productsRoute(request, env);
    if (pathname === "/api/orders") return ordersRoute(request, env);
    if (pathname.startsWith("/api/admin/")) return withHeaders(await adminRoute(request, env, ctx, pathname), ADMIN_HEADERS);
    if (pathname.startsWith("/api/")) return json(404, errorBody("not_found"));
    if (pathname.startsWith("/media/")) {
      if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
      return servePhoto(env.BUCKET, pathname, request);
    }

    // Anything else is a static file (normally served before this Worker runs).
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
