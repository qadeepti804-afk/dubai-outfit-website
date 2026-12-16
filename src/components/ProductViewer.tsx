import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, MessageCircle, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { productPhotoFrames } from "../data/images";
import { useCart } from "../context/CartContext";
import { useCatalog } from "../context/CatalogContext";
import { usePricing } from "../context/PricingContext";
import { useI18n } from "../i18n/context";
import { findCategory, offeredSizes, type Product } from "../lib/catalog";
import { flyToBag } from "../lib/flyToBag";
import { orderLink, resolveBag } from "../lib/order";
import { MAX_QTY, WHOLESALE_MIN_QTY, type UnitPrice } from "../lib/pricing";
import { lockScroll } from "../lib/scrollLock";
import { cn } from "../utils/cn";
import { Button } from "./ui/Button";
import { PhotoSoon } from "./ui/PhotoSoon";
import { Price } from "./ui/Price";
import { Stars } from "./ui/Stars";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ProductViewerProps = {
  product: Product | null;
  onClose: () => void;
};

/**
 * Quick view for a product.
 * If several photos exist (01-sol-naciente-01.jpg, -02.jpg…), dragging the photo turns the garment.
 * With a single photo it simply shows that photo; with none, the "photo coming soon" frame.
 * In wholesale mode a quantity stepper starts at the minimum per style and "add" adds that many.
 */
export default function ProductViewer({ product, onClose }: ProductViewerProps) {
  const { addToCart } = useCart();
  const { categories } = useCatalog();
  const { mode, sale, priceOf, pricesCurrent } = usePricing();
  const { t, L } = useI18n();
  const wholesale = mode === "wholesale";

  const frames = useMemo(() => (product ? productPhotoFrames(product) : []), [product]);
  const spins = frames.length > 1;
  const sizes = useMemo(() => (product ? offeredSizes(product, categories) : []), [product, categories]);
  const colors = product?.colors ?? [];

  const [frame, setFrame] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  // The first size and colour are chosen until the customer picks another (also when the catalogue
  // changes under an open quick view and the chosen one is gone).
  const chosenSize = sizes.includes(size) ? size : (sizes[0] ?? "");
  const chosenColor = colors.includes(color) ? color : (colors[0] ?? "");

  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const onCloseRef = useRef(onClose);
  const drag = useRef<{ startX: number; startFrame: number } | null>(null);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Start fresh each time a product opens; wholesale starts at the minimum pieces per style.
  useEffect(() => {
    if (!product) return;
    setFrame(0);
    setSize("");
    setColor("");
    setQty(wholesale ? WHOLESALE_MIN_QTY : 1);
    setAdded(false);
  }, [product, wholesale]);

  // While open: lock page scroll, move focus inside, keep Tab inside, close on Escape,
  // and give focus back to the card that opened it.
  useEffect(() => {
    if (!product) return;
    const opener = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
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
  }, [product]);

  // The "Added" confirmation on the button reverts after a moment.
  useEffect(() => {
    if (!added) return;
    const timer = window.setTimeout(() => setAdded(false), 1800);
    return () => window.clearTimeout(timer);
  }, [added]);

  const turnTo = (next: number) => {
    const count = frames.length;
    setFrame(((next % count) + count) % count);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!spins) return;
    drag.current = { startX: event.clientX, startFrame: frame };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const width = event.currentTarget.clientWidth || 1;
    const steps = Math.round(((event.clientX - drag.current.startX) / width) * frames.length);
    turnTo(drag.current.startFrame + steps);
  };

  const handleStageKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      turnTo(frame + (event.key === "ArrowLeft" ? -1 : 1));
    }
  };

  /** Retail adds one piece; wholesale adds what the stepper says. */
  const pieces = wholesale ? qty : 1;

  const handleAdd = () => {
    if (!product) return;
    flyToBag(photoRef.current); // no photo, no flight
    const details = t.bag.lineDetails(chosenSize, chosenColor);
    addToCart(
      { productId: product.id, size: chosenSize, color: chosenColor },
      pieces,
      t.viewer.addedToast(L(product.name), details, pieces, wholesale)
    );
    setAdded(true);
  };

  const unit: UnitPrice = product ? priceOf(product) : {};
  const category = product ? findCategory(categories, product.category) : undefined;
  // Ordering straight from here skips the bag, so it must meet the wholesale minimum on its own.
  const directBlocked = wholesale && pieces < WHOLESALE_MIN_QTY;

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          key="viewer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/55 sm:items-center sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="viewer-title"
            initial={{ y: 32 }}
            animate={{ y: 0 }}
            exit={{ y: 24 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative grid max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-[2rem] bg-paper sm:rounded-[2rem] md:grid-cols-2"
          >
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              aria-label={t.a11y.closeViewer}
              className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-paper/90 text-ink transition-colors hover:bg-tint"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onKeyDown={spins ? handleStageKey : undefined}
              tabIndex={spins ? 0 : undefined}
              aria-label={spins ? t.viewer.dragSpin : undefined}
              className={cn(
                "relative aspect-[4/5] bg-tint md:aspect-auto md:min-h-[34rem]",
                spins && "cursor-grab touch-pan-y select-none active:cursor-grabbing"
              )}
            >
              {frames[frame] ? (
                <img
                  ref={photoRef}
                  src={frames[frame]}
                  alt={L(product.imageAlt)}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <PhotoSoon className="absolute inset-0" />
              )}
              {spins && (
                <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-paper/90 px-3 py-1.5 text-sm">
                  {t.viewer.dragSpin} ({t.viewer.frameOf(frame + 1, frames.length)})
                </p>
              )}
            </div>

            <div className="flex flex-col p-6 sm:p-8">
              {category && <p className="text-[15px] text-muted">{L(category.name)}</p>}
              <h2 id="viewer-title" className="mt-1 pr-10 font-display text-3xl leading-tight sm:text-4xl">
                {L(product.name)}
              </h2>

              {unit.price !== undefined ? (
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <p className="text-xl font-bold">
                    <Price unit={unit} suffix="MXN" perPiece={wholesale} />
                  </p>
                  {unit.discount !== undefined && (
                    <span className="rounded-full bg-brand px-2.5 py-0.5 text-[13px] font-bold text-white">
                      <span aria-hidden="true">-{unit.discount}%</span>
                      <span className="sr-only">{t.sale.offAria(unit.discount)}</span>
                    </span>
                  )}
                </div>
              ) : (
                wholesale && <p className="mt-3 font-bold text-brand">{t.mode.askPrice}</p>
              )}
              {wholesale && <p className="mt-1 text-sm text-muted">{t.mode.minimum(WHOLESALE_MIN_QTY)}</p>}

              {/* Only built-in pieces have reviews; new ones show no stars rather than made-up numbers. */}
              {product.rating !== undefined && product.reviews !== undefined && (
                <div className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <Stars rating={product.rating} size={14} label={t.testimonials.ratingImg(product.rating)} />
                  <span>
                    {product.rating.toFixed(1)} ({product.reviews})
                  </span>
                </div>
              )}

              <p className="mt-5 leading-relaxed text-muted">{L(product.description)}</p>

              {/* With a single colour it is still shown (and chosen), so the order says which one. */}
              {colors.length > 0 && (
                <fieldset className="mt-7">
                  <legend className="font-bold">{t.viewer.color}</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {colors.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={option === chosenColor}
                        onClick={() => setColor(option)}
                        className={cn(
                          "min-h-11 rounded-full border px-4 py-1.5 font-medium transition-colors",
                          option === chosenColor ? "border-ink bg-ink text-white" : "border-ink/20 text-ink hover:border-ink"
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {sizes.length > 0 && (
                <fieldset className="mt-7">
                  <legend className="font-bold">{t.viewer.size}</legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {sizes.map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={option === chosenSize}
                        onClick={() => setSize(option)}
                        className={cn(
                          "h-11 min-w-12 rounded-full border px-4 font-medium transition-colors",
                          option === chosenSize ? "border-ink bg-ink text-white" : "border-ink/20 text-ink hover:border-ink"
                        )}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {wholesale && (
                <div className="mt-7">
                  <p id="viewer-qty-label" className="font-bold">
                    {t.viewer.quantity}
                  </p>
                  <div
                    role="group"
                    aria-labelledby="viewer-qty-label"
                    className="mt-3 inline-flex items-center rounded-full border border-line bg-paper"
                  >
                    <button
                      type="button"
                      onClick={() => setQty((current) => Math.max(1, current - 1))}
                      disabled={qty <= 1}
                      aria-label={t.viewer.decrease}
                      className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-tint disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    {/* <output> is a polite live region: the new number is read out after each tap. */}
                    <output className="w-12 text-center text-lg font-bold tabular-nums">{qty}</output>
                    <button
                      type="button"
                      onClick={() => setQty((current) => Math.min(MAX_QTY.wholesale, current + 1))}
                      disabled={qty >= MAX_QTY.wholesale}
                      aria-label={t.viewer.increase}
                      className="grid h-11 w-11 place-items-center rounded-full transition-colors hover:bg-tint disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              <Button onClick={handleAdd} className={cn("mt-8 w-full", added && "bg-brand")}>
                {added ? (
                  <>
                    <Check className="h-5 w-5" aria-hidden="true" />
                    {t.viewer.added}
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                    {wholesale ? t.viewer.addPieces(pieces) : t.viewer.addToBag}
                  </>
                )}
              </Button>

              {/* Skip the bag: order just this piece, size and colour straight away. */}
              {directBlocked ? (
                <>
                  <button
                    type="button"
                    disabled
                    className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-[#157a3c] font-bold text-[#157a3c] opacity-45"
                  >
                    <MessageCircle className="h-5 w-5" aria-hidden="true" />
                    {t.bag.buyNow}
                  </button>
                  <p className="mt-2 text-center text-sm text-muted">{t.viewer.buyNowMin(WHOLESALE_MIN_QTY)}</p>
                </>
              ) : (
                <a
                  href={orderLink(
                    resolveBag([{ productId: product.id, size: chosenSize, color: chosenColor, qty: pieces }], [product], priceOf),
                    t,
                    L,
                    { mode, sale }
                  )}
                  // A sale that ended while the phone slept: show the new price instead of sending the old one.
                  onClick={(event) => {
                    if (!pricesCurrent()) event.preventDefault();
                  }}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full border-2 border-[#157a3c] font-bold text-[#157a3c] transition-colors duration-300 hover:bg-[#157a3c] hover:text-white"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                  {t.bag.buyNow}
                </a>
              )}

              <p className="mt-4 text-center text-sm text-muted">{t.viewer.shipping}</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
