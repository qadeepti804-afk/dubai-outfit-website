import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { HttpError } from "./http.js";

export const COOKIE_NAME = "do_admin";
export const SESSION_SECONDS = 7 * 24 * 60 * 60; // 604800

function secret(): string {
  const value = process.env.ADMIN_SESSION_SECRET;
  if (!value) throw new HttpError(500, "not_configured");
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

/** base64url(expiry in ms) + "." + base64url(HMAC-SHA256(ADMIN_SESSION_SECRET, first part)). */
export function createSessionToken(now = Date.now()): string {
  const payload = Buffer.from(String(now + SESSION_SECONDS * 1000)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined, now = Date.now()): boolean {
  if (!token || token.length > 200) return false;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return false;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const expiry = Number(Buffer.from(payload, "base64url").toString("utf8"));
  return Number.isFinite(expiry) && expiry > now;
}

/** Constant-time comparison: hash both sides so the lengths match, then timingSafeEqual. */
export function passwordMatches(given: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new HttpError(500, "not_configured");
  const candidate = typeof given === "string" && given.length <= 1000 ? given : "";
  const a = createHash("sha256").update(candidate, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b) && candidate.length > 0;
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return undefined;
}

export function hasValidSession(request: Request): boolean {
  return verifySessionToken(readCookie(request, COOKIE_NAME));
}

/** 401 unless the request carries a valid session cookie. */
export function requireSession(request: Request): void {
  if (!hasValidSession(request)) throw new HttpError(401, "unauthorized");
}

/** Secure everywhere except plain http on localhost (vercel dev), where the browser would drop it. */
function isLocalHttp(request: Request): boolean {
  const url = new URL(request.url);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  return url.protocol === "http:" && local;
}

function cookie(request: Request, value: string, maxAge: number): string {
  const parts = [`${COOKIE_NAME}=${value}`, "HttpOnly", "SameSite=Strict", "Path=/api/admin", `Max-Age=${maxAge}`];
  if (!isLocalHttp(request)) parts.push("Secure");
  return parts.join("; ");
}

export function sessionCookie(request: Request): string {
  return cookie(request, createSessionToken(), SESSION_SECONDS);
}

export function clearedSessionCookie(request: Request): string {
  return cookie(request, "", 0);
}
