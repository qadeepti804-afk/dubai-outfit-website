import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { productPhoto } from "../data/images";
import { useI18n } from "../i18n/context";
import { ease } from "../lib/motion";
import { bagTotal, formatPrice, MAX_QTY, orderLink, resolveBag } from "../lib/order";
import { lockScroll } from "../lib/scrollLock";
import { LinkButton } from "./ui/Button";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** The bag: slides in from the right, lists the pieces, and sends the whole order by WhatsApp. */
export default function CartDrawer() {
  const { items, count, bagOpen, closeBag, setQty, remove, clear } = useCart();
  const { t, L } = useI18n();
  const { products } = useCatalog();
  const lines = useMemo(() => resolveBag(items, products), [items, products]);
  const { total, hasUnpriced } = bagTotal(lines);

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
                {t.bag.title} <span className="font-sans text-base text-muted">({count})</span>
              </h2>
              <button
                ref={closeRef}
                type="button"
                onClick={closeBag}
                aria-label={t.bag.close}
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
                <p className="mt-2 font-display text-2xl">{t.bag.empty}</p>
                <p className="max-w-xs text-muted">{t.bag.emptyHint}</p>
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
                      return (
                        <motion.li
                          key={`${line.productId}-${line.size}`}
                          layout
                          initial={{ opacity: 0, x: 28 }}
                          animate={{ opacity: 1, x: 0, transition: { duration: 0.4, ease, delay: 0.1 + i * 0.05 } }}
                          exit={{ opacity: 0, x: -28, transition: { duration: 0.2 } }}
                          className="flex gap-4 rounded-3xl bg-tint p-3"
                        >
                          <img
                            src={productPhoto(line.product)}
                            alt=""
                            width={80}
                            height={100}
                            className="h-[6.25rem] w-20 shrink-0 rounded-2xl object-cover"
                          />
                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-display text-lg leading-snug">{name}</p>
                              <button
                                type="button"
                                onClick={() => remove(line.productId, line.size)}
                                aria-label={line.size ? `${t.bag.remove}: ${name}, ${t.bag.size} ${line.size}` : `${t.bag.remove}: ${name}`}
                                className="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink"
                              >
                                <X className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            {line.size && (
                              <p className="text-sm text-muted">
                                {t.bag.size} {line.size}
                              </p>
                            )}
                            <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                              <div className="flex items-center rounded-full border border-line bg-paper">
                                <button
                                  type="button"
                                  onClick={() => setQty(line.productId, line.size, line.qty - 1)}
                                  aria-label={t.bag.decrease(name)}
                                  className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-tint"
                                >
                                  <Minus className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <span className="w-7 text-center font-bold tabular-nums">{line.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => setQty(line.productId, line.size, line.qty + 1)}
                                  disabled={line.qty >= MAX_QTY}
                                  aria-label={t.bag.increase(name)}
                                  className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-tint disabled:opacity-40"
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                              {line.lineTotal !== undefined ? (
                                <p className="font-bold tabular-nums text-brand">{formatPrice(line.lineTotal, t.locale)}</p>
                              ) : (
                                <p className="text-right text-sm text-muted">{t.bag.priceTbd}</p>
                              )}
                            </div>
                          </div>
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
                      <span className="text-right text-muted">{t.bag.priceTbd}</span>
                    ) : (
                      <span className="font-display text-3xl tabular-nums">
                        {formatPrice(total, t.locale)} <span className="font-sans text-base text-muted">MXN</span>
                      </span>
                    )}
                  </div>
                  {hasUnpriced && total > 0 && <p className="mt-1 text-right text-sm text-muted">{t.bag.totalTbd}</p>}
                  <p className="mt-3 text-sm leading-relaxed text-muted">{t.bag.note}</p>

                  <a
                    href={orderLink(lines, t, L)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#157a3c] font-bold text-white shadow-lg shadow-[#157a3c]/25 transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    {t.bag.order}
                  </a>
                  <button
                    type="button"
                    onClick={clear}
                    className="mt-3 w-full text-center text-sm text-muted underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    {t.bag.clear}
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
