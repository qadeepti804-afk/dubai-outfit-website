import { orderCodeFrom } from "./orders";
import type { BagItem } from "./order";
import type { PriceMode } from "./pricing";

/**
 * The order number for the bag as it is now, and saving the order for the admin's "Pedidos" tab.
 *
 * The same bag keeps the same number (Copy, then Send = one order). Any change to the bag (another piece,
 * a different size, emptying it) gets a new number on the next Copy or Send. Each "slot" keeps its own
 * number: the retail bag, the wholesale bag, and the product viewer's "buy now" button.
 */
export type OrderSlot = PriceMode | "direct";

const storageKey = (slot: OrderSlot) => `dubai-outfits-order-${slot}`;

type Stored = { code: string; bag: string };

/** What identifies the bag's contents. */
const bagKey = (items: readonly BagItem[]) => JSON.stringify(items.map((item) => [item.productId, item.size, item.color, item.qty]));

function readStored(slot: OrderSlot): Stored | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(storageKey(slot)) ?? "null");
    if (typeof parsed === "object" && parsed !== null && typeof (parsed as Stored).code === "string" && typeof (parsed as Stored).bag === "string") {
      return parsed as Stored;
    }
  } catch {
    // Unreadable or unavailable storage: a new number.
  }
  return null;
}

/** The number this bag already has, if any (for the Send link before it is pressed). */
export function existingOrderCode(slot: OrderSlot, items: readonly BagItem[]): string | undefined {
  const stored = readStored(slot);
  return stored && stored.bag === bagKey(items) ? stored.code : undefined;
}

/** The number for this bag: the one it already has, or a new one (remembered for the next press). */
export function orderCodeFor(slot: OrderSlot, items: readonly BagItem[]): string {
  const existing = existingOrderCode(slot, items);
  if (existing) return existing;
  const code = orderCodeFrom(crypto.getRandomValues(new Uint8Array(6)));
  try {
    window.localStorage.setItem(storageKey(slot), JSON.stringify({ code, bag: bagKey(items) } satisfies Stored));
  } catch {
    // Without storage the number still works for this order; Copy then Send may just save it twice.
  }
  return code;
}

/**
 * Saves the order in the background. Never blocks or breaks the WhatsApp message: `keepalive` lets the request
 * finish while the phone switches to WhatsApp, and any failure is ignored (the chat is still the order).
 */
export function saveOrder(code: string, mode: PriceMode, items: readonly BagItem[]): void {
  try {
    void fetch("/api/orders", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        mode,
        items: items.map(({ productId, size, color, qty }) => ({ productId, size, color, qty })),
      }),
    }).catch(() => undefined);
  } catch {
    // fetch itself unavailable: nothing to do.
  }
}
