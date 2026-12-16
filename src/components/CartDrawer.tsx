import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Info, MessageCircle, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { usePricing } from "../context/PricingContext";
import { productPhoto } from "../data/images";
import { useI18n } from "../i18n/context";
import { ease } from "../lib/motion";
import { bagTotal, formatPrice, orderLink, resolveBag, wholesaleShortfall, type BagLine } from "../lib/order";
import { MAX_QTY, WHOLESALE_MIN_QTY } from "../lib/pricing";
import { lockScroll } from "../lib/scrollLock";
import { LinkButton } from "./ui/Button";
import { PhotoSoon } from "./ui/PhotoSoon";
import { Price } from "./ui/Price";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

const NO_SHORTFALL = new Map<string, number>();

/**
 * Lines of the same style next to each other (styles in the order they were first added), so the
 * wholesale minimum note sits right under its style and the order message reads style by style.
 */
function groupByStyle(lines: BagLine[]): BagLine[] {
  const first = new Map<string, number>();
  lines.forEach((line, i) => {
    if (!first.has(line.productId)) first.set(line.productId, i);
  });
  return [...lines].sort((a, b) => (first.get(a.productId) ?? 0) - (first.get(b.productId) ?? 0));
}

/**
 * The bag: slides in from the right, lists the pieces, and sends the whole order by WhatsApp.
 * In wholesale mode it is the wholesale order: its own lines, per-piece prices, and the order button
 * waits until every style has the minimum number of pieces.
 */
export default function CartDrawer() {
  const { items, count, bagOpen, closeBag, setQty, remove, clear } = useCart();
  const { t, L } = useI18n();
  const { products } = useCatalog();
  const { mode, sale, priceOf, pricesCurrent } = usePricing();
  const wholesale = mode === "wholesale";
  const lines = useMemo(() => {
    const resolved = resolveBag(items, products, priceOf);
    return wholesale ? groupByStyle(resolved) : resolved;
  }, [items, products, priceOf, wholesale]);
  const { total, hasUnpriced } = bagTotal(lines);
  // Styles still below the wholesale minimum, with how many pieces each one is missing.
  const shortfall = useMemo(() => (wholesale ? wholesaleShortfall(lines) : NO_SHORTFALL), [lines, wholesale]);
  const blocked = shortfall.size > 0;

  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // While open: lock page scroll, focus inside, keep Tab inside, close on Escape, return focus after.
  useEffect(() => {
    if (!bagOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeBag();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKeyDown);
      opener?.focus();
    };
  }, [bagOpen, closeBag]);

  return (
    <AnimatePresence>
      {bagOpen && (
        <motion.div
          key="bag"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[85] bg-ink/45"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeBag();
          }}
        >
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="bag-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease }}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-paper shadow-2xl shadow-ink/25 sm:rounded-l-[2rem]"
          >
            <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
              <h2 id="bag-title" className="font-display text-2xl">
                {wholesale ? t.bag.titleWholesale : t.bag.title} <span className="font-sans text-base text-muted">({count})</span>
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={closeBag}
                aria-label={wholesale ? t.bag.closeWholesale : t.bag.close}
                className="grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-tint"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-8 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-tint text-brand">
                  <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                </span>
                <p className="mt-2 font-display text-2xl">{wholesale ? t.bag.emptyWholesale : t.bag.empty}</p>
                <p className="max-w-xs text-muted">{wholesale ? t.bag.emptyHintWholesale(WHOLESALE_MIN_QTY) : t.bag.emptyHint}</p>
                <LinkButton href="#coleccion" onClick={closeBag} className="mt-4">
                  {t.bag.emptyCta}
                </LinkButton>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-3 overflow-y-auto px-6 py-5">
                  <AnimatePresence initial={false}>
                    {lines.map((line, i) => {
                      const name = L(line.product.name);
                      const photo = productPhoto(line.product);
                      const details = [line.size && `${t.bag.size} ${line.size}`, line.color && `${t.bag.color} ${line.color}`].filter(Boolean);
                      // The same piece can sit in the bag in several sizes and colours: say which line a button is for.
                      const lineName = details.length > 0 ? `${name}, ${details.join(", ")}` : name;
                      const missing = shortfall.get(line.productId);
                      const lastOfStyle = lines[i + 1]?.productId !== line.productId;
                      return (
                        <motion.li
                          key={JSON.stringify([line.productId, line.size, line.color])}
                          layout
                          initial={{ opacity: 0, x: 28 }}
                          animate={{ opacity: 1, x: 0, transition: { duration: 0.4, ease, delay: 0.1 + i * 0.05 } }}
                          exit={{ opacity: 0, x: -28, transition: { duration: 0.2 } }}
                          className="rounded-3xl bg-tint p-3"
                        >
                          <div className="flex gap-4">
                            {photo ? (
                              <img
                                src={photo}
                                alt=""
                                width={80}
                                height={100}
                                className="h-[6.25rem] w-20 shrink-0 rounded-2xl object-cover"
                              />
                            ) : (
                              <PhotoSoon compact decorative className="h-[6.25rem] w-20 shrink-0 rounded-2xl" />
                            )}
                            <div className="flex min-w-0 flex-1 flex-col">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-display text-lg leading-snug">{name}</p>
                                <button
                                  type="button"
                                  onClick={() => remove(line)}
                                  aria-label={`${t.bag.remove}: ${lineName}`}
                                  className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink"
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              {details.length > 0 && <p className="text-sm text-muted">{details.join(" · ")}</p>}
                              {wholesale && line.unit.price !== undefined && (
                                <p className="text-sm text-muted">
                                  <Price unit={line.unit} perPiece />
                                </p>
                              )}
                              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                                <div className="flex items-center rounded-full border border-line bg-paper">
                                  <button
                                    type="button"
                                    onClick={() => setQty(line, line.qty - 1)}
                                    aria-label={t.bag.decrease(lineName)}
                                    className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-tint"
                                  >
                                    <Minus className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                  <span className="min-w-7 px-0.5 text-center font-bold tabular-nums">{line.qty}</span>
                                  <button
                                    type="button"
                                    onClick={() => setQty(line, line.qty + 1)}
                                    disabled={line.qty >= MAX_QTY[mode]}
                                    aria-label={t.bag.increase(lineName)}
                                    className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-tint disabled:opacity-40"
                                  >
                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                </div>
                                {line.lineTotal !== undefined ? (
                                  <p className="text-right font-bold tabular-nums text-brand">
                                    {formatPrice(line.lineTotal, t.locale)}
                                    {line.originalTotal !== undefined && (
                                      <s className="block text-xs font-medium text-muted">
                                        <span className="sr-only">{t.sale.regularPrice}: </span>
                                        {formatPrice(line.originalTotal, t.locale)}
                                      </s>
                                    )}
                                  </p>
                                ) : (
                                  <p className="text-right text-sm text-muted">{wholesale ? t.mode.askPrice : t.bag.priceTbd}</p>
                                )}
                              </div>
                            </div>
                          </div>
                          {/* Once per style, under its last line: how many pieces it still needs. */}
                          {missing !== undefined && lastOfStyle && (
                            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-paper px-3 py-2 text-sm font-medium text-brand">
                              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                              {t.bag.missing(missing)}
                            </p>
                          )}
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>

                <div className="border-t border-line px-6 pb-6 pt-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="font-bold">{t.bag.total}</span>
                    {/* Only pieces without a price (e.g. new ones from the admin page): no "$0" total. */}
                    {total === 0 && hasUnpriced ? (
                      <span className="text-right text-muted">{wholesale ? t.mode.priceTbd : t.bag.priceTbd}</span>
                    ) : (
                      <span className="font-display text-3xl tabular-nums">
                        {formatPrice(total, t.locale)} <span className="font-sans text-base text-muted">MXN</span>
                      </span>
                    )}
                  </div>
                  {hasUnpriced && total > 0 && <p className="mt-1 text-right text-sm text-muted">{t.bag.totalTbd}</p>}
                  <p className="mt-3 text-sm leading-relaxed text-muted">{wholesale ? t.bag.noteWholesale : t.bag.note}</p>

                  {blocked ? (
                    <>
                      {/* Wholesale prices need the minimum per style: say why before the (disabled) button. */}
                      <p id="bag-blocked" className="mt-4 flex items-start gap-2 text-sm font-medium text-brand">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        {t.bag.orderBlocked(WHOLESALE_MIN_QTY)}
                      </p>
                      <button
                        type="button"
                        disabled
                        aria-describedby="bag-blocked"
                        className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#157a3c] font-bold text-white opacity-45"
                      >
                        <MessageCircle className="h-5 w-5" aria-hidden="true" />
                        {t.bag.order}
                      </button>
                    </>
                  ) : (
                    <a
                      href={orderLink(lines, t, L, { mode, sale })}
                      // A sale that ended while the phone slept: show the new prices instead of sending old ones.
                      onClick={(event) => {
                        if (!pricesCurrent()) event.preventDefault();
                      }}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#157a3c] font-bold text-white shadow-lg shadow-[#157a3c]/25 transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
                    >
                      <MessageCircle className="h-5 w-5" aria-hidden="true" />
                      {t.bag.order}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={clear}
                    className="mt-3 w-full text-center text-sm text-muted underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    {wholesale ? t.bag.clearWholesale : t.bag.clear}
                  </button>
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
