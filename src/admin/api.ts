/**
 * Talks to the admin API (api/admin/*). Same origin; the session lives in an HttpOnly
 * cookie, so this file never sees or stores any secret.
 */
import type { CatalogData, CategoryDef, Product, Sale } from "../lib/catalog";
import type { OrderPage, OrderStatus } from "../lib/orders";

/** What the server holds. Every field is null when nothing has been saved yet (the shop shows its built-in list). */
export type CatalogState = {
  products: Product[] | null;
  categories: CategoryDef[] | null;
  sale: Sale | null;
  updatedAt: string | null;
};

/** Every state-changing request carries this header (CSRF guard on the server). */
const CSRF_HEADER = { "X-Requested-With": "dubai-admin" } as const;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail?: string;
  readonly body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown>) {
    const code = typeof body.error === "string" ? body.error : status === 0 ? "network" : `http_${status}`;
    super(code);
    this.status = status;
    this.code = code;
    this.detail = typeof body.detail === "string" ? body.detail : undefined;
    this.body = body;
  }
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  try {
    const data: unknown = await response.json();
    return typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    throw new ApiError(0, { error: "network" });
  }
  if (!response.ok) throw new ApiError(response.status, await readJson(response));
  return response;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function toCatalogState(body: Record<string, unknown>): CatalogState {
  return {
    products: Array.isArray(body.products) ? (body.products as Product[]) : null,
    categories: Array.isArray(body.categories) ? (body.categories as CategoryDef[]) : null,
    sale: isRecord(body.sale) ? (body.sale as Sale) : null,
    updatedAt: typeof body.updatedAt === "string" ? body.updatedAt : null,
  };
}

/** True when the session cookie is valid. Network problems count as "not signed in". */
export async function checkSession(): Promise<boolean> {
  try {
    await request("/api/admin/session");
    return true;
  } catch {
    return false;
  }
}

export async function login(password: string): Promise<void> {
  await request("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...CSRF_HEADER },
    body: JSON.stringify({ password }),
  });
}

export async function logout(): Promise<void> {
  await request("/api/admin/logout", { method: "POST", headers: { ...CSRF_HEADER } });
}

export async function getCatalog(): Promise<CatalogState> {
  const response = await request("/api/admin/catalog");
  return toCatalogState(await readJson(response));
}

/**
 * Saves the whole catalogue (products, categories and sale; sale null = no sale). A 409 error carries
 * what the server holds now in error.body (see conflictState).
 */
export async function saveCatalog(data: CatalogData, baseUpdatedAt: string | null): Promise<CatalogState> {
  const response = await request("/api/admin/catalog", {
    method: "PUT",
    headers: { "Content-Type": "application/json", ...CSRF_HEADER },
    // schema 3 (2026-12-18): this page knows the home-page switch and category pictures (see worker/index.ts).
    body: JSON.stringify({ products: data.products, categories: data.categories, sale: data.sale, baseUpdatedAt, schema: 3 }),
  });
  return toCatalogState(await readJson(response));
}

/** The catalogue the server holds now, sent along with a 409 conflict. */
export function conflictState(error: ApiError): CatalogState {
  return toCatalogState(error.body);
}

/**
 * Uploads one prepared photo and returns its public URL. Uses XMLHttpRequest because
 * fetch cannot report upload progress.
 */
export function uploadPhoto(photo: Blob, onProgress?: (fraction: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.withCredentials = true;
    xhr.setRequestHeader("Content-Type", photo.type);
    xhr.setRequestHeader("X-Requested-With", CSRF_HEADER["X-Requested-With"]);
    xhr.responseType = "text";
    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total);
      };
    }
    xhr.onload = () => {
      let body: Record<string, unknown> = {};
      try {
        const parsed: unknown = JSON.parse(xhr.responseText || "{}");
        if (typeof parsed === "object" && parsed !== null) body = parsed as Record<string, unknown>;
      } catch {
        // Not JSON (e.g. a platform error page); handled below by status.
      }
      if (xhr.status >= 200 && xhr.status < 300 && typeof body.url === "string") {
        onProgress?.(1);
        resolve(body.url);
      } else {
        reject(new ApiError(xhr.status >= 200 && xhr.status < 300 ? 500 : xhr.status, body));
      }
    };
    xhr.onerror = () => reject(new ApiError(0, { error: "network" }));
    xhr.ontimeout = () => reject(new ApiError(0, { error: "network" }));
    xhr.timeout = 120_000;
    xhr.send(photo);
  });
}

/* ───────────────────────── Orders (Pedidos) ───────────────────────── */

/** Newest first, 50 at a time; `status` null = every status, `before` = the previous page's nextBefore. */
export async function getOrders(status: OrderStatus | null, before: number | null): Promise<OrderPage> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (before !== null) params.set("before", String(before));
  const query = params.toString();
  const response = await request(`/api/admin/orders${query ? `?${query}` : ""}`);
  return (await response.json()) as OrderPage;
}

export async function setOrderStatus(code: string, status: OrderStatus): Promise<void> {
  await request("/api/admin/orders/status", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...CSRF_HEADER },
    body: JSON.stringify({ code, status }),
  });
}

export async function deleteOrder(code: string): Promise<void> {
  await request("/api/admin/orders/delete", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...CSRF_HEADER },
    body: JSON.stringify({ code }),
  });
}
