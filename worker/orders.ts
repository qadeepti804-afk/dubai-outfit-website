/**
 * Saved orders in D1 (database "dubai-outfits-orders", binding DB). Schema and queries as approved on
 * 2026-12-19: two tables, no customer data, names in English, prices in centavos.
 */
import { offeredSizes, type CatalogData } from "../src/lib/catalog";
import {
  isOrderCode,
  isOrderStatus,
  MAX_ORDER_LINES,
  ORDER_STATUSES,
  type OrderLine,
  type OrderPage,
  type OrderRecord,
  type OrderStatus,
} from "../src/lib/orders";
import { MAX_QTY, unitPrice, WHOLESALE_MIN_QTY, type PriceMode } from "../src/lib/pricing";
import { HttpError } from "./http";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (
    id          INTEGER PRIMARY KEY,
    code        TEXT    NOT NULL UNIQUE,
    created_at  INTEGER NOT NULL,
    mode        TEXT    NOT NULL CHECK (mode IN ('retail','wholesale')),
    total_cents INTEGER NOT NULL,
    sale_pct    INTEGER,
    status      TEXT    NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','shipped','cancelled'))
  )`,
  `CREATE INDEX IF NOT EXISTS orders_by_status ON orders (status, id)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    line        INTEGER NOT NULL,
    product_id  TEXT    NOT NULL,
    name        TEXT    NOT NULL,
    size        TEXT,
    color       TEXT,
    qty         INTEGER NOT NULL CHECK (qty > 0),
    price_cents INTEGER,
    PRIMARY KEY (order_id, line)
  ) WITHOUT ROWID`,
];

/** The tables are created once per Worker instance (IF NOT EXISTS makes later runs no-ops). */
let schemaReady: Promise<void> | null = null;

function ensureSchema(db: D1Database): Promise<void> {
  schemaReady ??= db
    .batch(SCHEMA.map((sql) => db.prepare(sql)))
    .then(() => undefined)
    .catch((error: unknown) => {
      schemaReady = null; // try again on the next request
      throw error;
    });
  return schemaReady;
}

/** Spam guard: at most this many new orders per hour (WhatsApp still works if it trips; only the record is skipped). */
const MAX_ORDERS_PER_HOUR = 60;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type CheckedLine = { productId: string; name: string; size: string; color: string; qty: number; priceCents: number | null };

/**
 * The order as it will be stored, or a 400 error. Only known products, sizes and colours they offer, whole
 * quantities within the shop's limits, and (wholesale) the minimum per style. Name and price come from the
 * catalogue, never from the request.
 */
function checkOrder(body: unknown, catalog: CatalogData, now: number) {
  if (!isRecord(body)) throw new HttpError(400, "invalid", "body must be {code, mode, items}");
  const { code, mode, items } = body;
  if (!isOrderCode(code)) throw new HttpError(400, "invalid", "code");
  if (mode !== "retail" && mode !== "wholesale") throw new HttpError(400, "invalid", "mode");
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ORDER_LINES) throw new HttpError(400, "invalid", "items");

  const productsById = new Map(catalog.products.map((product) => [product.id, product]));
  const seen = new Set<string>();
  const perStyle = new Map<string, number>();
  let salePct: number | null = null;

  const lines = items.map((item: unknown): CheckedLine => {
    if (!isRecord(item)) throw new HttpError(400, "invalid", "item");
    const { productId, size = "", color = "", qty } = item;
    if (typeof productId !== "string" || typeof size !== "string" || typeof color !== "string") throw new HttpError(400, "invalid", "item");
    const product = productsById.get(productId);
    if (!product) throw new HttpError(400, "unknown_product", productId);
    // Empty = not chosen; anything else must be one the product offers.
    if (size && !offeredSizes(product, catalog.categories).includes(size)) throw new HttpError(400, "invalid_size", productId);
    if (color && !(product.colors ?? []).includes(color)) throw new HttpError(400, "invalid_color", productId);
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY[mode as PriceMode]) {
      throw new HttpError(400, "invalid_qty", productId);
    }
    const key = JSON.stringify([productId, size, color]);
    if (seen.has(key)) throw new HttpError(400, "duplicate_line", productId);
    seen.add(key);
    perStyle.set(productId, (perStyle.get(productId) ?? 0) + qty);

    const unit = unitPrice(product, mode, catalog.sale, now);
    if (unit.discount !== undefined) salePct = unit.discount;
    return {
      productId,
      name: product.name.en.trim() || product.name.es,
      size,
      color,
      qty,
      priceCents: unit.price === undefined ? null : Math.round(unit.price * 100),
    };
  });

  if (mode === "wholesale") {
    for (const [productId, pieces] of perStyle) {
      if (pieces < WHOLESALE_MIN_QTY) throw new HttpError(400, "below_minimum", productId);
    }
  }

  const totalCents = lines.reduce((sum, line) => sum + (line.priceCents === null ? 0 : line.priceCents * line.qty), 0);
  return { code, mode, lines, totalCents, salePct };
}

/**
 * POST /api/orders. Returns "created", or "exists" when this code was saved before (the customer pressed
 * Copy and then Send: one order, not two).
 */
export async function createOrder(db: D1Database, body: unknown, catalog: CatalogData, now: number): Promise<"created" | "exists"> {
  const order = checkOrder(body, catalog, now);
  await ensureSchema(db);

  if (await db.prepare("SELECT 1 FROM orders WHERE code = ?").bind(order.code).first()) return "exists";

  const nowSeconds = Math.floor(now / 1000);
  const recent = await db
    .prepare(`SELECT created_at FROM orders ORDER BY id DESC LIMIT 1 OFFSET ${MAX_ORDERS_PER_HOUR - 1}`)
    .first<{ created_at: number }>();
  if (recent && recent.created_at > nowSeconds - 3600) throw new HttpError(429, "too_many_orders");

  // One all-or-nothing batch. A line's statement fails if the same code was saved a moment ago by another
  // request (the order row is then the earlier one, and its lines already exist): that is "exists" too.
  const statements = [
    db
      .prepare("INSERT INTO orders (code, created_at, mode, total_cents, sale_pct) VALUES (?, ?, ?, ?, ?) ON CONFLICT (code) DO NOTHING")
      .bind(order.code, nowSeconds, order.mode, order.totalCents, order.salePct),
    ...order.lines.map((line, i) =>
      db
        .prepare(
          `INSERT INTO order_items (order_id, line, product_id, name, size, color, qty, price_cents)
           VALUES ((SELECT id FROM orders WHERE code = ?), ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(order.code, i + 1, line.productId, line.name, line.size || null, line.color || null, line.qty, line.priceCents)
    ),
  ];
  try {
    await db.batch(statements);
  } catch (error) {
    if (await db.prepare("SELECT 1 FROM orders WHERE code = ?").bind(order.code).first()) return "exists";
    throw error;
  }
  return "created";
}

const PAGE_SIZE = 50;

type OrderRow = { id: number; code: string; created_at: number; mode: "retail" | "wholesale"; total_cents: number; sale_pct: number | null; status: OrderStatus };
type ItemRow = { order_id: number; name: string; size: string | null; color: string | null; qty: number; price_cents: number | null };

/** GET /api/admin/orders?status=&before= : newest first, 50 at a time, with the count per status. */
export async function listOrders(db: D1Database, params: URLSearchParams): Promise<OrderPage> {
  await ensureSchema(db);
  const status = params.get("status");
  if (status !== null && !isOrderStatus(status)) throw new HttpError(400, "invalid", "status");
  const beforeRaw = params.get("before");
  const before = beforeRaw === null ? null : Number(beforeRaw);
  if (before !== null && (!Number.isSafeInteger(before) || before < 1)) throw new HttpError(400, "invalid", "before");

  // Two plain variants (with or without the status) so SQLite can use the (status, id) index.
  const where = [status !== null ? "status = ?" : null, before !== null ? "id < ?" : null].filter(Boolean);
  const binds = [status, before].filter((value) => value !== null);
  const listSql = `SELECT id, code, created_at, mode, total_cents, sale_pct, status FROM orders${
    where.length ? ` WHERE ${where.join(" AND ")}` : ""
  } ORDER BY id DESC LIMIT ${PAGE_SIZE + 1}`;

  const [list, countRows] = await db.batch([
    db.prepare(listSql).bind(...binds),
    db.prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status"),
  ]);
  const rows = (list.results as OrderRow[]).slice(0, PAGE_SIZE);
  const hasMore = list.results.length > PAGE_SIZE;

  const itemsByOrder = new Map<number, OrderLine[]>();
  if (rows.length > 0) {
    const items = await db
      .prepare(
        `SELECT order_id, name, size, color, qty, price_cents FROM order_items
         WHERE order_id IN (${rows.map(() => "?").join(", ")}) ORDER BY order_id, line`
      )
      .bind(...rows.map((row) => row.id))
      .all<ItemRow>();
    for (const item of items.results) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push({ name: item.name, size: item.size ?? "", color: item.color ?? "", qty: item.qty, priceCents: item.price_cents });
      itemsByOrder.set(item.order_id, list);
    }
  }

  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const row of countRows.results as { status: string; n: number }[]) {
    if (isOrderStatus(row.status)) counts[row.status] = row.n;
  }

  const orders: OrderRecord[] = rows.map((row) => ({
    id: row.id,
    code: row.code,
    createdAt: row.created_at * 1000,
    mode: row.mode,
    totalCents: row.total_cents,
    salePct: row.sale_pct,
    status: row.status,
    items: itemsByOrder.get(row.id) ?? [],
  }));
  return { orders, counts, nextBefore: hasMore ? rows[rows.length - 1].id : null };
}

/** POST /api/admin/orders/status {code, status} */
export async function setOrderStatus(db: D1Database, body: unknown): Promise<void> {
  if (!isRecord(body) || !isOrderCode(body.code) || !isOrderStatus(body.status)) throw new HttpError(400, "invalid", "body must be {code, status}");
  await ensureSchema(db);
  const result = await db.prepare("UPDATE orders SET status = ? WHERE code = ?").bind(body.status, body.code).run();
  if (result.meta.changes === 0) throw new HttpError(404, "not_found");
}

/** POST /api/admin/orders/delete {code}: the order and its lines (also without foreign-key enforcement). */
export async function deleteOrder(db: D1Database, body: unknown): Promise<void> {
  if (!isRecord(body) || !isOrderCode(body.code)) throw new HttpError(400, "invalid", "body must be {code}");
  await ensureSchema(db);
  const [, removed] = await db.batch([
    db.prepare("DELETE FROM order_items WHERE order_id = (SELECT id FROM orders WHERE code = ?)").bind(body.code),
    db.prepare("DELETE FROM orders WHERE code = ?").bind(body.code),
  ]);
  if (removed.meta.changes === 0) throw new HttpError(404, "not_found");
}
