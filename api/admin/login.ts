/** POST /api/admin/login {password} -> 204 + session cookie, or 401 {error:"wrong_password"}. */
import { ADMIN_HEADERS, HttpError, readJson, requireCsrfHeader, route, sleep } from "../_lib/http.js";
import { passwordMatches, sessionCookie } from "../_lib/session.js";

export default route(
  {
    async POST(request) {
      requireCsrfHeader(request);
      const body = await readJson(request, 4 * 1024);
      const password = typeof body === "object" && body !== null ? (body as { password?: unknown }).password : undefined;
      if (!passwordMatches(password)) {
        await sleep(700); // slows down guessing
        throw new HttpError(401, "wrong_password");
      }
      return new Response(null, { status: 204, headers: { "Set-Cookie": sessionCookie(request) } });
    },
  },
  ADMIN_HEADERS,
);
