/**
 * Catalog and photo storage in the public Vercel Blob store.
 *
 * Layout (prefix is "" in production, "preview/" or "development/" elsewhere, so tests never
 * touch the live shop):
 *   ${prefix}catalog/products.json          the catalog, overwritten in place; customers read it via the CDN
 *   ${prefix}catalog/versions/<etag>.json   an immutable copy of each saved catalog, named after the ETag
 *                                           products.json got when that catalog was written
 *   ${prefix}products/<random>.<ext>        product photos
 *
 * Why the versions folder: after products.json is overwritten, the Blob CDN keeps serving the old
 * content for up to its cacheControlMaxAge (60 s). For a public store there is no way around that on
 * the same URL: a cache-busting query string still HITs the cached copy, and `?cache=0` /
 * `get(..., { useCache: false })` only work for private stores (both verified against this store).
 * head() goes to the Blob API, not the CDN, so it always returns the current ETag; the file
 * versions/<that ETag>.json has only ever held that one content, so whatever the CDN returns for it
 * is current. Saves use put(..., { ifMatch }) on products.json, so two saves can never silently
 * overwrite each other even if they race.
 */
import { randomBytes } from "node:crypto";
import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, del, get, head, list, put } from "@vercel/blob";
import { sanitizeProducts, type Catalog, type Product } from "../../src/lib/catalog.js";
import { HttpError, sleep } from "./http.js";

export function blobPrefix(): string {
  const env = process.env.VERCEL_ENV;
  return env === "production" ? "" : `${env || "development"}/`;
}

const catalogPath = () => `${blobPrefix()}catalog/products.json`;
const versionsFolder = () => `${blobPrefix()}catalog/versions/`;
const photosFolder = () => `${blobPrefix()}products/`;

const ONE_YEAR = 365 * 24 * 60 * 60;
const VERSIONS_TO_KEEP = 5;
/** Uploaded photos that no saved catalog ever used are deleted only after this long. */
const UNSAVED_UPLOAD_GRACE_MS = 6 * 60 * 60 * 1000;

export type StoredCatalog = { products: Product[]; updatedAt: string; etag: string };
type CatalogData = Omit<StoredCatalog, "etag">;

const cleanEtag = (etag: string | null | undefined) => (etag ?? "").replace(/^W\//, "").replace(/"/g, "");

function token(): string {
  const value = process.env.BLOB_READ_WRITE_TOKEN;
  if (!value) throw new HttpError(500, "not_configured");
  return value;
}

function parseCatalog(text: string): CatalogData {
  const data = JSON.parse(text) as Partial<Catalog>;
  const products = sanitizeProducts(data.products);
  if (!products.ok) throw new Error(`stored catalog is invalid: ${products.error}`);
  if (typeof data.updatedAt !== "string") throw new Error("stored catalog has no updatedAt");
  return { products: products.value, updatedAt: data.updatedAt };
}

async function headOrNull(pathname: string) {
  try {
    return await head(pathname, { token: token() });
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

async function fetchText(url: string): Promise<{ status: number; text: string; etag: string }> {
  const response = await fetch(url); // Node's fetch keeps no HTTP cache
  const text = response.status === 200 ? await response.text() : "";
  return { status: response.status, text, etag: cleanEtag(response.headers.get("etag")) };
}

/** Customer read: through the Blob CDN (no API operation), so it may lag a save by up to ~60 s. */
export async function readCatalogCached(): Promise<CatalogData | null> {
  const result = await get(catalogPath(), { access: "public", token: token() });
  if (!result) return null;
  if (result.statusCode !== 200) throw new Error(`catalog read returned ${result.statusCode}`);
  return parseCatalog(await new Response(result.stream).text());
}

/** Admin read: always the latest saved catalog (see the comment at the top of this file). */
export async function readCatalogFresh(): Promise<StoredCatalog | null> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const meta = await headOrNull(catalogPath());
    if (!meta) return null;
    const etag = cleanEtag(meta.etag);

    // 1) The immutable copy named after the current ETag (head first, so the CDN never caches a 404 for it).
    const version = await headOrNull(`${versionsFolder()}${etag}.json`);
    if (version) {
      const copy = await fetchText(version.url);
      if (copy.status === 200) return { ...parseCatalog(copy.text), etag };
    }

    // 2) No copy (a save is between its two writes, or the copy was lost): products.json itself is
    //    good only if the response's own ETag proves it is the current content.
    const direct = await fetchText(meta.url);
    if (direct.status === 200 && direct.etag === etag) return { ...parseCatalog(direct.text), etag };

    await sleep(400 * (attempt + 1));
  }
  throw new HttpError(503, "busy", "could not read the latest catalog, try again in a minute");
}

/**
 * Save the catalog unless someone saved since `current` was read (null = nothing was stored).
 * Returns null when another save got there first.
 */
export async function writeCatalog(products: Product[], current: StoredCatalog | null): Promise<StoredCatalog | null> {
  let updatedAt = new Date().toISOString();
  // updatedAt identifies a version for the 409 check, so it must change on every save.
  if (current && updatedAt <= current.updatedAt) updatedAt = new Date(Date.parse(current.updatedAt) + 1).toISOString();
  // Legacy Vercel code (the shop now runs on the Cloudflare Worker in worker/): it still writes the
  // version-1 format (products only), which the Worker reads fine.
  const catalog = { version: 1 as const, updatedAt, products };
  const body = JSON.stringify(catalog);
  const common = {
    access: "public" as const,
    token: token(),
    contentType: "application/json; charset=utf-8",
    addRandomSuffix: false,
  };

  let etag: string;
  try {
    const result = await put(catalogPath(), body, {
      ...common,
      cacheControlMaxAge: 60, // the minimum Blob allows: customers see a save within about a minute
      ...(current ? { allowOverwrite: true, ifMatch: `"${current.etag}"` } : { allowOverwrite: false }),
    });
    etag = cleanEtag(result.etag);
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return null;
    if (!current && error instanceof BlobError && /already exists/i.test(error.message)) return null;
    throw error;
  }

  // Same ETag means same content, so overwriting is harmless.
  await put(`${versionsFolder()}${etag}.json`, body, { ...common, allowOverwrite: true, cacheControlMaxAge: ONE_YEAR });
  return { products, updatedAt, etag };
}

async function listAll(prefix: string) {
  const blobs: Awaited<ReturnType<typeof list>>["blobs"] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ token: token(), prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

/** origin + path, so the same photo matches whatever query string or hash it carries. */
function photoKey(url: string): string | null {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${decodeURIComponent(parsed.pathname)}`;
  } catch {
    return null; // site-relative images (built-in products) are not in the store
  }
}

function usedPhotos(products: Product[]): Set<string> {
  const keys = new Set<string>();
  for (const product of products) {
    const key = photoKey(product.image);
    if (key) keys.add(key);
  }
  return keys;
}

/** This store's public host, e.g. "abc123.public.blob.vercel-storage.com" (the store id is part of the token). */
function storeHost(): string {
  const storeId = token().split("_")[3] ?? "";
  return `${storeId}.public.blob.vercel-storage.com`.toLowerCase();
}

/**
 * Ids of products whose photo is a new reference (not in `current`) into this store's and this
 * environment's products/ folder, but no longer exists there (e.g. it was cleaned up after another save).
 * Saving such a product would show customers a broken image.
 */
export async function findMissingPhotos(products: Product[], current: StoredCatalog | null): Promise<string[]> {
  const known = usedPhotos(current?.products ?? []);
  const host = storeHost();
  const folder = photosFolder();
  const toCheck: { id: string; pathname: string }[] = [];
  for (const product of products) {
    const key = photoKey(product.image);
    if (!key || known.has(key)) continue;
    const url = new URL(product.image);
    const pathname = decodeURIComponent(url.pathname).replace(/^\//, "");
    if (url.hostname.toLowerCase() === host && pathname.startsWith(folder)) toCheck.push({ id: product.id, pathname });
  }
  const missing = await Promise.all(toCheck.map(async ({ id, pathname }) => ((await headOrNull(pathname)) ? null : id)));
  return missing.filter((id): id is string => id !== null);
}

/**
 * After a save: delete photos in this environment's products/ folder (listed from this store, so
 * nothing else can match) that the new catalog no longer uses. Photos the previous catalog used go
 * right away; uploads that were never saved only after a grace period, so a photo uploaded while a
 * product is still being edited in another tab is not lost. Also prunes old catalog versions.
 * Best effort: the save already succeeded, failures are only logged.
 */
export async function cleanupAfterSave(previous: Product[], saved: StoredCatalog): Promise<void> {
  try {
    const before = usedPhotos(previous);
    const now = usedPhotos(saved.products);
    const folder = photosFolder();
    const cutoff = Date.now() - UNSAVED_UPLOAD_GRACE_MS;
    const photos = (await listAll(folder))
      .filter((blob) => blob.pathname.startsWith(folder))
      .filter((blob) => {
        const key = photoKey(blob.url);
        if (!key || now.has(key)) return false;
        return before.has(key) || blob.uploadedAt.getTime() < cutoff;
      })
      .map((blob) => blob.url);

    const currentVersion = `${versionsFolder()}${saved.etag}.json`;
    const versions = (await listAll(versionsFolder()))
      .filter((blob) => blob.pathname.startsWith(versionsFolder()) && blob.pathname !== currentVersion)
      .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime())
      .slice(VERSIONS_TO_KEEP - 1)
      .map((blob) => blob.url);

    const doomed = [...photos, ...versions];
    for (let i = 0; i < doomed.length; i += 100) await del(doomed.slice(i, i + 100), { token: token() });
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

/** Store a photo under a random, unguessable name; returns its public URL. */
export async function storePhoto(bytes: Uint8Array, type: ImageType): Promise<string> {
  const name = randomBytes(18).toString("base64url");
  const result = await put(`${photosFolder()}${name}.${type.ext}`, Buffer.from(bytes), {
    access: "public",
    token: token(),
    contentType: type.mime,
    addRandomSuffix: false,
    allowOverwrite: false,
    cacheControlMaxAge: ONE_YEAR, // never overwritten: a new photo always gets a new name
  });
  return result.url;
}
