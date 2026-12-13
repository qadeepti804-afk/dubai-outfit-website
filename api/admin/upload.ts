/**
 * POST /api/admin/upload — raw image bytes as the body (Content-Type image/webp|image/jpeg|image/png,
 * at most 4 MB) -> 200 {url}. 413 too large, 415 not a WebP/JPEG/PNG file, 400 empty body.
 */
import { ADMIN_HEADERS, HttpError, json, readBody, requireCsrfHeader, route } from "../_lib/http.js";
import { requireSession } from "../_lib/session.js";
import { IMAGE_MIME_TYPES, sniffImage, storePhoto } from "../_lib/store.js";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel's request body limit is 4.5 MB

export default route(
  {
    async POST(request) {
      requireSession(request);
      requireCsrfHeader(request);
      const declared = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      if (!IMAGE_MIME_TYPES.includes(declared)) throw new HttpError(415, "unsupported_type", "send a WebP, JPEG or PNG image");
      const bytes = await readBody(request, MAX_BYTES);
      if (bytes.byteLength === 0) throw new HttpError(400, "empty");
      // Trust the file signature, not the header: the stored type is what the bytes really are.
      const type = sniffImage(bytes);
      if (!type) throw new HttpError(415, "unsupported_type", "the file is not a WebP, JPEG or PNG image");
      return json(200, { url: await storePhoto(bytes, type) });
    },
  },
  ADMIN_HEADERS,
);
