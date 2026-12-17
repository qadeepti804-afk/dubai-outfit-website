/**
 * Catalog and photo storage in R2 (ported from api/_lib/store.ts, which used Vercel Blob).
 *
 * Layout in the bucket:
 *   catalog/products.json        the saved catalog: {version: 2, updatedAt, products, categories, sale}
 *                                (version 1, before 2026-12-16, held only products; it still reads fine)
 *   products/<random>.<ext>      product photos, served by this Worker at /media/products/<random>.<ext>
 *
 * R2 reads are strongly consistent, so the admin always sees the latest save with a plain get().
 * Saves are conditional on the ETag that was read (put ... onlyIf), so two saves can never silently
 * overwrite each other.
 * Local development (cf dev) uses a simulated bucket on disk, so tests never touch the live shop.
 */
import { sanitizeCatalogData, type Catalog, type CatalogData, type CategoryDef, type Product } from "../src/lib/catalog";

export const CATALOG_KEY = "catalog/products.json";
export const PHOTOS_PREFIX = "products/";
/** Public path prefix for photos; the stored product.image is site-relative so it works on any domain. */
export const MEDIA_PATH = "/media/";

/** Uploaded photos that no saved catalog ever used are deleted only after this long. */
const UNSAVED_UPLOAD_GRACE_MS = 6 * 60 * 60 * 1000;

export type StoredCatalog = CatalogData & { updatedAt: string; etag: string };

/** The stored JSON as it may be found: version 1 has no categories and no sale. */
type StoredJson = { version?: unknown; updatedAt?: unknown; products?: unknown; categories?: unknown; sale?: unknown };

function parseCatalog(text: string): CatalogData & { updatedAt: string } {
  const data = JSON.parse(text) as StoredJson;
  // A version-1 object reads as DEFAULT_CATEGORIES and no sale (sanitizeCatalogData fills them in), so
  // the shop looks the same until the owner's next save writes version 2.
  const catalog = sanitizeCatalogData({ products: data.products, categories: data.categories, sale: data.sale });
  if (!catalog.ok) throw new Error(`stored catalog is invalid: ${catalog.error}`);
  if (typeof data.updatedAt !== "string") throw new Error("stored catalog has no updatedAt");
  return { ...catalog.value, updatedAt: data.updatedAt };
}

/** The latest saved catalog, or null when nothing has been saved yet. */
export async function readCatalog(bucket: R2Bucket): Promise<StoredCatalog | null> {
  const object = await bucket.get(CATALOG_KEY);
  if (!object) return null;
  return { ...parseCatalog(await object.text()), etag: object.etag };
}

/**
 * Save the catalog unless someone saved since `current` was read (null = nothing was stored).
 * Returns null when another save got there first.
 */
export async function writeCatalog(bucket: R2Bucket, data: CatalogData, current: StoredCatalog | null): Promise<StoredCatalog | null> {
  let updatedAt = new Date().toISOString();
  // updatedAt identifies a version for the 409 check, so it must change on every save.
  if (current && updatedAt <= current.updatedAt) updatedAt = new Date(Date.parse(current.updatedAt) + 1).toISOString();
  const { products, categories, sale } = data;
  const catalog: Catalog = { version: 2, updatedAt, products, categories, sale };
  const options: R2PutOptions = { httpMetadata: { contentType: "application/json; charset=utf-8" } };

  if (current) {
    options.onlyIf = { etagMatches: current.etag };
  } else if (await bucket.head(CATALOG_KEY)) {
    return null; // someone saved the first catalog meanwhile
  }
  const result = await bucket.put(CATALOG_KEY, JSON.stringify(catalog), options);
  if (!result) return null; // the ETag no longer matched: another save won
  return { products, categories, sale, updatedAt, etag: result.etag };
}

/** The bucket key for a product image that lives in this bucket, or null for any other image (or "" = no photo). */
function photoKeyFromImage(image: string): string | null {
  if (!image.startsWith(`${MEDIA_PATH}${PHOTOS_PREFIX}`)) return null;
  const key = decodeURIComponent(image.slice(MEDIA_PATH.length).split(/[?#]/)[0]);
  // Only plain names directly inside products/ (no "..", no sub folders).
  return /^products\/[A-Za-z0-9_-]+\.(webp|jpg|png)$/.test(key) ? key : null;
}

/** Photos in this bucket that a catalogue uses: product photos and category pictures (same folder). */
function usedPhotos(products: readonly Product[], categories: readonly CategoryDef[] = []): Set<string> {
  const keys = new Set<string>();
  for (const item of [...products, ...categories]) {
    const key = item.image ? photoKeyFromImage(item.image) : null;
    if (key) keys.add(key);
  }
  return keys;
}

/**
 * Ids of products whose photo is a new reference (not in `current`) into this bucket but no longer
 * exists (e.g. it was cleaned up after another save). Saving such a product would show a broken image.
 */
export async function findMissingPhotos(
  bucket: R2Bucket,
  products: readonly Product[],
  current: StoredCatalog | null,
  categories: readonly CategoryDef[] = []
): Promise<string[]> {
  const known = usedPhotos(current?.products ?? [], current?.categories ?? []);
  const toCheck: { id: string; key: string }[] = [];
  // Category pictures are reported as "category:<id>".
  const items = [...products.map((p) => ({ id: p.id, image: p.image })), ...categories.map((c) => ({ id: `category:${c.id}`, image: c.image ?? "" }))];
  for (const { id, image } of items) {
    // No photo yet (image "", e.g. pasted in bulk), a bundled /assets/ photo or an https URL: nothing to check.
    if (!image.startsWith(MEDIA_PATH)) continue;
    const key = photoKeyFromImage(image);
    if (!key) {
      toCheck.push({ id, key: "" }); // a /media/ path that can never exist
      continue;
    }
    if (!known.has(key)) toCheck.push({ id, key });
  }
  const missing = await Promise.all(toCheck.map(async ({ id, key }) => (key && (await bucket.head(key)) ? null : id)));
  return missing.filter((id): id is string => id !== null);
}

async function listAll(bucket: R2Bucket, prefix: string): Promise<R2Object[]> {
  const objects: R2Object[] = [];
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix, cursor, limit: 1000 });
    objects.push(...page.objects);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return objects;
}

/**
 * After a save: delete photos the new catalog no longer uses. Photos the previous catalog used go
 * right away; uploads that were never saved only after a grace period, so a photo uploaded while a
 * product is still being edited in another tab is not lost. Best effort: failures are only logged.
 */
export async function cleanupAfterSave(
  bucket: R2Bucket,
  previous: { products: readonly Product[]; categories: readonly CategoryDef[] },
  saved: StoredCatalog
): Promise<void> {
  try {
    const before = usedPhotos(previous.products, previous.categories);
    const now = usedPhotos(saved.products, saved.categories);
    const cutoff = Date.now() - UNSAVED_UPLOAD_GRACE_MS;
    const doomed = (await listAll(bucket, PHOTOS_PREFIX))
      .filter((object) => !now.has(object.key) && (before.has(object.key) || object.uploaded.getTime() < cutoff))
      .map((object) => object.key);
    for (let i = 0; i < doomed.length; i += 1000) await bucket.delete(doomed.slice(i, i + 1000));
  } catch (error) {
    console.error("[api] cleanup after save failed:", error instanceof Error ? error.message : error);
  }
}

export type ImageType = { mime: "image/webp" | "image/jpeg" | "image/png"; ext: "webp" | "jpg" | "png" };
export const IMAGE_MIME_TYPES: readonly string[] = ["image/webp", "image/jpeg", "image/png"];

/** The real image type from the file signature (magic bytes), or null. */
export function sniffImage(bytes: Uint8Array): ImageType | null {
  const has = (signature: number[], offset = 0) =>
    bytes.length >= offset + signature.length && signature.every((byte, i) => bytes[offset + i] === byte);
  if (has([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (has([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (has([0x52, 0x49, 0x46, 0x46]) && has([0x57, 0x45, 0x42, 0x50], 8)) return { mime: "image/webp", ext: "webp" };
  return null;
}

function randomName(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Store a photo under a random, unguessable name; returns its site-relative URL. */
export async function storePhoto(bucket: R2Bucket, bytes: Uint8Array, type: ImageType): Promise<string> {
  const key = `${PHOTOS_PREFIX}${randomName()}.${type.ext}`;
  await bucket.put(key, bytes, {
    httpMetadata: { contentType: type.mime, cacheControl: "public, max-age=31536000, immutable" },
  });
  return `${MEDIA_PATH}${key}`;
}

/** GET /media/products/<name>: the photo, cached for a year (names are never reused). */
export async function servePhoto(bucket: R2Bucket, pathname: string, request: Request): Promise<Response> {
  const key = photoKeyFromImage(pathname);
  if (!key) return new Response("Not found", { status: 404 });
  const object = await bucket.get(key, { onlyIf: request.headers });
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("X-Content-Type-Options", "nosniff");
  // Precondition matched (If-None-Match): the browser's copy is current.
  if (!("body" in object)) return new Response(null, { status: 304, headers });
  return new Response(object.body, { headers });
}
