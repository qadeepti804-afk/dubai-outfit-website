/** Small helpers shared by the API functions. Files in api/_lib are not routes. */

export type Handler = (request: Request) => Promise<Response> | Response;
type Method = "GET" | "POST" | "PUT";

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail?: string;

  constructor(status: number, code: string, detail?: string) {
    super(code);
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

/** Headers every /api/admin/* response carries. */
export const ADMIN_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  const result = new Headers(headers);
  result.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers: result });
}

export function errorBody(code: string, detail?: string): { error: string; detail?: string } {
  return detail === undefined ? { error: code } : { error: code, detail };
}

/**
 * Build a Vercel Node function (Web-standard `fetch` export) from per-method handlers.
 * Unknown methods get 405; thrown HttpErrors become `{error, detail?}` JSON; `baseHeaders`
 * are added to every response that does not set them itself.
 */
export function route(handlers: Partial<Record<Method, Handler>>, baseHeaders: Record<string, string> = {}) {
  const allow = Object.keys(handlers).join(", ");
  return {
    async fetch(request: Request): Promise<Response> {
      let response: Response;
      try {
        const handler = handlers[request.method as Method];
        response = handler ? await handler(request) : json(405, errorBody("method_not_allowed"), { Allow: allow });
      } catch (error) {
        if (error instanceof HttpError) {
          response = json(error.status, errorBody(error.code, error.detail));
        } else {
          console.error("[api] unexpected error:", error instanceof Error ? error.message : error);
          response = json(500, errorBody("server_error"));
        }
      }
      for (const [name, value] of Object.entries(baseHeaders)) {
        if (!response.headers.has(name)) response.headers.set(name, value);
      }
      return response;
    },
  };
}

/** Read the request body, refusing anything larger than `limit` bytes (413). */
export async function readBody(request: Request, limit: number): Promise<Uint8Array> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) throw new HttpError(413, "too_large");
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel().catch(() => undefined);
      throw new HttpError(413, "too_large");
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readJson(request: Request, limit: number): Promise<unknown> {
  const body = await readBody(request, limit);
  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}

/**
 * CSRF guard for state-changing admin requests. A browser cannot send a custom header
 * cross-site without a CORS preflight (which this API never approves), and the session
 * cookie is SameSite=Strict on top of that.
 */
export function requireCsrfHeader(request: Request): void {
  if (request.headers.get("x-requested-with") !== "dubai-admin") throw new HttpError(403, "csrf");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
