import { bindings, type CloudflareConfig } from "cf/config";

/**
 * Cloudflare setup for the Dubai Outfits shop.
 * - The built site (dist/) is served as static assets: free and unlimited.
 * - worker/index.ts runs only for /api/* (admin, product list, orders) and /media/* (product photos).
 * - BUCKET (R2) holds the saved catalogue (catalog/products.json) and the photos (products/...).
 * - DB (D1 "dubai-outfits-orders") holds the saved orders (worker/orders.ts creates its two tables).
 * - Secret values are set outside this file: .dev.vars locally, `cf deploy --secrets-file` or
 *   `cf workers secrets update` in production.
 */
export default {
  accountId: "99842b895f659a7ce8ef43678a083d05",
  worker: {
    name: "dubai-outfits",
    entrypoint: "./worker/index.ts",
    // The shop's own domain (the zone is on this Cloudflare account). No workers.dev link.
    domains: ["dubaioutfits.net", "www.dubaioutfits.net"],
    workersDev: false,
    compatibilityDate: "2026-12-08",
    compatibilityFlags: ["nodejs_compat"],
    observability: { enabled: true },
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/media/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      BUCKET: bindings.r2({ name: "dubai-outfits-catalog" }),
      DB: bindings.d1({ name: "dubai-outfits-orders", id: "d9b5c6ab-7439-44fc-83ca-1a0aa88ab881" }),
      ADMIN_PASSWORD: bindings.secret(),
      ADMIN_SESSION_SECRET: bindings.secret(),
    },
  },
} satisfies CloudflareConfig;
