/**
 * Saved orders (the admin's "Pedidos" tab), shared by the shop, the admin page and the Worker.
 * Pure code: no browser-, Vite- or Worker-specific APIs.
 *
 * The shop never sends names or prices: only which product, size, colour and how many. The Worker looks up
 * the rest in the saved catalogue and stores the product's English name and the price at that moment.
 * Nothing about the customer is stored.
 */

export const ORDER_STATUSES = ["pending", "paid", "shipped", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);

/**
 * The order number in the WhatsApp message, e.g. "A7K3QF": made by the customer's phone (so WhatsApp opens at
 * once), 6 characters from 32 that cannot be confused when read aloud or typed (no 0/O, 1/I).
 */
export const ORDER_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ORDER_CODE_LENGTH = 6;
const ORDER_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{6}$/;

export const isOrderCode = (value: unknown): value is string => typeof value === "string" && ORDER_CODE_PATTERN.test(value);

/** A code from random bytes (crypto.getRandomValues); 32 symbols, so each byte maps evenly. */
export function orderCodeFrom(bytes: Uint8Array): string {
  let code = "";
  for (let i = 0; i < ORDER_CODE_LENGTH; i++) code += ORDER_CODE_ALPHABET[bytes[i] % ORDER_CODE_ALPHABET.length];
  return code;
}

/** Most lines one order may have. */
export const MAX_ORDER_LINES = 100;

/** One saved line, as the admin API returns it. Prices in centavos; null = "price to be confirmed". */
export type OrderLine = { name: string; size: string; color: string; qty: number; priceCents: number | null };

/** One saved order, as the admin API returns it. `createdAt` is in milliseconds. */
export type OrderRecord = {
  id: number;
  code: string;
  createdAt: number;
  mode: "retail" | "wholesale";
  totalCents: number;
  salePct: number | null;
  status: OrderStatus;
  items: OrderLine[];
};

/** GET /api/admin/orders: newest first, `nextBefore` = pass as ?before= for the next page (null = no more). */
export type OrderPage = {
  orders: OrderRecord[];
  counts: Record<OrderStatus, number>;
  nextBefore: number | null;
};
