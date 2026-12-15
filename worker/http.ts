/** Small helpers shared by the Worker's API routes (ported from api/_lib/http.ts). */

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

/** Add headers the response does not set itself (responses from fetch/R2 may be immutable, so copy). */
export function withHeaders(response: Response, headers: Record<string, string>): Response {
  const result = new Response(response.body, response);
  for (const [name, value] of Object.entries(headers)) {
    if (!result.headers.has(name)) result.headers.set(name, value);
  }
  return result;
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
