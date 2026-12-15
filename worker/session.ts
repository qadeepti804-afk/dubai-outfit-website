/**
 * Admin sessions (ported from api/_lib/session.ts to Web Crypto).
 * Token = base64url(expiry in ms) + "." + base64url(HMAC-SHA256(ADMIN_SESSION_SECRET, first part)).
 * Stateless: changing ADMIN_SESSION_SECRET signs every device out.
 */
import { HttpError } from "./http";

export type Secrets = { ADMIN_PASSWORD?: string; ADMIN_SESSION_SECRET?: string };

export const COOKIE_NAME = "do_admin";
export const SESSION_SECONDS = 7 * 24 * 60 * 60; // 604800

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const binary = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secrets: Secrets): Promise<CryptoKey> {
  const secret = secrets.ADMIN_SESSION_SECRET;
  if (!secret) throw new HttpError(500, "not_configured");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSessionToken(secrets: Secrets, now = Date.now()): Promise<string> {
  const payload = toBase64Url(encoder.encode(String(now + SESSION_SECONDS * 1000)));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secrets), encoder.encode(payload)));
  return `${payload}.${toBase64Url(signature)}`;
}

export async function verifySessionToken(secrets: Secrets, token: string | undefined, now = Date.now()): Promise<boolean> {
  if (!token || token.length > 200) return false;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return false;
  const given = fromBase64Url(signature);
  if (!given) return false;
  // crypto.subtle.verify compares in constant time.
  const valid = await crypto.subtle.verify("HMAC", await hmacKey(secrets), given, encoder.encode(payload));
  if (!valid) return false;
  const decoded = fromBase64Url(payload);
  const expiry = decoded ? Number(new TextDecoder().decode(decoded)) : NaN;
  return Number.isFinite(expiry) && expiry > now;
}

/** Constant-time comparison: hash both sides so the lengths match, then compare. */
export async function passwordMatches(secrets: Secrets, given: unknown): Promise<boolean> {
  const expected = secrets.ADMIN_PASSWORD;
  if (!expected) throw new HttpError(500, "not_configured");
  const candidate = typeof given === "string" && given.length <= 1000 ? given : "";
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(candidate)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b) && candidate.length > 0;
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

export function hasValidSession(secrets: Secrets, request: Request): Promise<boolean> {
  return verifySessionToken(secrets, readCookie(request, COOKIE_NAME));
}

/** 401 unless the request carries a valid session cookie. */
export async function requireSession(secrets: Secrets, request: Request): Promise<void> {
  if (!(await hasValidSession(secrets, request))) throw new HttpError(401, "unauthorized");
}

/** Secure everywhere except plain http on localhost (local dev), where the browser would drop it. */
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

export async function sessionCookie(secrets: Secrets, request: Request): Promise<string> {
  return cookie(request, await createSessionToken(secrets), SESSION_SECONDS);
}

export function clearedSessionCookie(request: Request): string {
  return cookie(request, "", 0);
}
