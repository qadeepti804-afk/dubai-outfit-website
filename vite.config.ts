import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { cloudflare } from "@cloudflare/vite-plugin";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  environments: {
    // The browser build only: two separate pages, the shop (/) and the owner's admin panel
    // (/admin, never linked from the shop). The Worker build (worker/index.ts) has its own entry.
    client: {
      build: {
        rollupOptions: {
          input: {
            index: path.resolve(__dirname, "index.html"),
            admin: path.resolve(__dirname, "admin.html"),
          },
        },
      },
    },
  },
});
