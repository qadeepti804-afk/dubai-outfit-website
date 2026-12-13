/**
 * POST /api/admin/logout -> 204 and clears the session cookie (401 without a valid session).
 * 403 without the CSRF header, and then the cookie is left alone: another website must not be
 * able to sign the owner out.
 */
import { ADMIN_HEADERS, errorBody, json, requireCsrfHeader, route } from "../_lib/http.js";
import { clearedSessionCookie, hasValidSession } from "../_lib/session.js";

export default route(
  {
    POST(request) {
      // First, before any Set-Cookie is built: a request without the header changes nothing.
      requireCsrfHeader(request);
      const headers = { "Set-Cookie": clearedSessionCookie(request) };
      // Past the CSRF check the cookie is cleared either way, so a stale or broken cookie never lingers.
      if (!hasValidSession(request)) return json(401, errorBody("unauthorized"), headers);
      return new Response(null, { status: 204, headers });
    },
  },
  ADMIN_HEADERS,
);
