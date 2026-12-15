/**
 * The shop's Cloudflare Worker. Static files (the shop and /admin) are served by Workers Static
 * Assets without running this code; it only runs for /api/* and /media/* (see cloudflare.config.ts).
 *
 * Routes (same contract as the former Vercel functions in api/):
 *   GET  /api/products        public product list; 503 when the saved catalog cannot be read
 *   POST /api/admin/login     {password} -> 204 + session cookie, 401 wrong_password
 *   POST /api/admin/logout    -> 204, clears the cookie (403 without the CSRF header)
 *   GET  /api/admin/session   -> 204 / 401
 *   GET  /api/admin/catalog   -> {products, updatedAt}, always the latest save
 *   PUT  /api/admin/catalog   {products, baseUpdatedAt} -> {products, updatedAt}; 400 / 409
 *   POST /api/admin/upload    raw WebP/JPEG/PNG bytes (max 4 MB) -> {url}
 *   GET  /media/products/...  product photos from R2
 */
import { sanitizeProducts } from "../src/lib/catalog";
import { ADMIN_HEADERS, errorBody, HttpError, json, readBody, readJson, requireCsrfHeader, sleep, withHeaders } from "./http";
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

const conflict = (current: StoredCatalog | null) =>
  json(409, { error: "conflict", products: current?.products ?? null, updatedAt: current?.updatedAt ?? null });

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
      const catalog = await readCatalog(env.BUCKET);
      return json(200, { products: catalog?.products ?? null, updatedAt: catalog?.updatedAt ?? null });
    },

    async PUT(request, env, ctx) {
      await requireSession(env, request);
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

      const current = await readCatalog(env.BUCKET);
      if ((current?.updatedAt ?? null) !== baseUpdatedAt) return conflict(current);

      const missing = await findMissingPhotos(env.BUCKET, products.value, current);
      if (missing.length > 0) throw new HttpError(400, "missing_photo", missing.join(", "));

      const saved = await writeCatalog(env.BUCKET, products.value, current);
      if (!saved) return conflict(await readCatalog(env.BUCKET)); // another save won the race

      // Photo cleanup runs after the response is sent.
      ctx.waitUntil(cleanupAfterSave(env.BUCKET, current?.products ?? [], saved));
      return json(200, { products: saved.products, updatedAt: saved.updatedAt });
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
    // Browsers must ask every time, so a save shows up on the next visit.
    return json(200, { products: catalog?.products ?? null, updatedAt: catalog?.updatedAt ?? null }, {
      "Cache-Control": "public, max-age=0, must-revalidate",
    });
  } catch (error) {
    // Not "nothing saved": say so, so the shop keeps the last list it saw.
    console.error("[api] /api/products failed:", error instanceof Error ? error.message : error);
    return json(503, errorBody("unavailable"), { "Cache-Control": "no-store", "Retry-After": "30" });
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
