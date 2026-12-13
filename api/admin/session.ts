/** GET /api/admin/session -> 204 when logged in, 401 otherwise. */
import { ADMIN_HEADERS, route } from "../_lib/http.js";
import { requireSession } from "../_lib/session.js";

export default route(
  {
    GET(request) {
      requireSession(request);
      return new Response(null, { status: 204 });
    },
  },
  ADMIN_HEADERS,
);
