import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { useCatalog } from "../context/CatalogContext";
import { usePricing } from "../context/PricingContext";
import { whatsappFor } from "../data/content";
import { productPhoto } from "../data/images";
import coverAll from "../assets/categories/todas.webp";
import coverKurti from "../assets/products/10-kurti-carmesi-dorado.webp";
import coverDresses from "../assets/products/14-vestido-cobalto-rosa.webp";
import coverUndergarments from "../assets/products/17-brasier-algodon.webp";
import coverNightwear from "../assets/products/18-pijama-chal-invierno.webp";
import { useI18n } from "../i18n/context";
import { onHomePage, type Category, type CategoryDef, type Product } from "../lib/catalog";
import { ease, inViewOnce, prefersReducedMotion } from "../lib/motion";
import { WHOLESALE_MIN_QTY } from "../lib/pricing";
import { cn } from "../utils/cn";
import { ModeSwitch } from "./ModeSwitch";
import { LinkButton } from "./ui/Button";
import { PhotoSoon } from "./ui/PhotoSoon";
import { Price } from "./ui/Price";
import { Reveal } from "./ui/Reveal";
import { SectionTitle } from "./ui/SectionTitle";
import ProductViewer from "./ProductViewer";

export default function Products() {
  const { t, L, locale } = useI18n();
  const { products, categories, ready } = useCatalog();
  const { mode } = usePricing();
  const [filter, setFilter] = useState<Category>("Todas");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const closeViewer = useCallback(() => setActiveProduct(null), []);

  const counts = useMemo(() => {
    const byCategory = new Map<string, number>();
    for (const product of products) byCategory.set(product.category, (byCategory.get(product.category) ?? 0) + 1);
    return byCategory;
  }, [products]);

  /** The pieces the owner put on the main page (the first view); everything else is only inside its category. */
  const featured = useMemo(() => products.filter(onHomePage), [products]);

  /**
   * "Destacados" (the main page's pieces) first, then the owner's categories in shop order. A category without
   * pieces yet (made in the admin before adding any) gets no tile: it would only open an empty grid. It appears
   * with its first piece. With nothing on the main page, the first category opens instead.
   */
  const tiles = useMemo(
    () => [
      ...(featured.length > 0 ? [{ id: "Todas", label: t.products.all, count: featured.length, cover: coverAll as string | null }] : []),
      ...categories
        .filter((category) => (counts.get(category.id) ?? 0) > 0)
        .map((category) => ({
          id: category.id,
          label: L(category.name),
          count: counts.get(category.id) ?? 0,
          cover: categoryCover(category, products),
        })),
    ],
    [categories, counts, products, featured, t, L]
  );
  // Up to five tiles fill one row as before; more become a swipeable row on every screen size.
  const manyTiles = tiles.length > 5;
  const row = useTileRow(manyTiles, tiles.length);

  // A category that was deleted or emptied while it was chosen (e.g. the saved catalogue arrived later) means the first tile.
  const activeFilter: Category = tiles.some((tile) => tile.id === filter) ? filter : (tiles[0]?.id ?? "Todas");

  const categoryNames = useMemo(() => new Map(categories.map((category) => [category.id, L(category.name)])), [categories, L]);

  const visible = useMemo(
    () => (activeFilter === "Todas" ? featured : products.filter((product) => product.category === activeFilter)),
    [activeFilter, products, featured]
  );

  return (
    <section id="coleccion" aria-labelledby="coleccion-title" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle id="coleccion-title" title={t.products.eyebrow} description={t.products.description} />
          {/* Right under the title on phones, so wholesale buyers find it without scrolling past the pieces. */}
          <Reveal delay={0.25} className="flex flex-col items-start gap-2 lg:items-end lg:pb-1">
            <ModeSwitch />
            <div aria-live="polite">
              <AnimatePresence initial={false}>
                {mode === "wholesale" && (
                  <motion.p
                    key="wholesale-note"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.3, ease }}
                    className="text-sm font-medium text-muted"
                  >
                    {t.mode.note(WHOLESALE_MIN_QTY)}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="relative mt-10">
          <div
            ref={row.ref}
            onScroll={row.update}
            className={cn(
              "-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              manyTiles
                ? "scroll-px-4 pt-1 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8"
                : "sm:mx-0 sm:overflow-visible sm:px-0"
            )}
          >
            <div
              role="group"
              aria-label={t.a11y.filterBy}
              className={cn("flex snap-x snap-mandatory gap-3", manyTiles ? "sm:gap-5" : "sm:grid sm:grid-cols-5 sm:gap-5")}
            >
              {tiles.map((tile) => (
                <CategoryTile
                  key={tile.id}
                  label={tile.label}
                  initial={Array.from(tile.label.trim())[0]?.toLocaleUpperCase(locale) ?? ""}
                  count={tile.count}
                  cover={tile.cover}
                  active={tile.id === activeFilter}
                  showCount={ready}
                  onSelect={() => setFilter(tile.id)}
                  className={manyTiles ? "sm:w-44 lg:w-48" : "sm:w-auto"}
                />
              ))}
            </div>
          </div>
          {/*
            The scrollbar is hidden and a mouse wheel only scrolls down, so from sm up a long row gets arrows
            (only toward the side that has more). Phones swipe.
          */}
          {manyTiles && !row.atStart && (
            <RowArrow direction={-1} label={t.a11y.prevCategories} onClick={() => row.scroll(-1)} />
          )}
          {manyTiles && !row.atEnd && (
            <RowArrow direction={1} label={t.a11y.nextCategories} onClick={() => row.scroll(1)} />
          )}
        </Reveal>

        <ul
          aria-label={t.products.regionLabel}
          aria-busy={!ready}
          className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4"
        >
          {/* Until the saved catalogue arrives, placeholders: a deleted piece must never flash on screen. */}
          {!ready && Array.from({ length: SKELETON_CARDS }, (_, i) => <SkeletonCard key={i} />)}
          {ready && (
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((product, i) => (
                <motion.li
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.2 } }}
                  viewport={inViewOnce}
                  transition={{ duration: 0.75, ease, delay: (i % 4) * 0.08 }}
                >
                  <ProductCard product={product} categoryName={categoryNames.get(product.category) ?? ""} onOpen={setActiveProduct} />
                </motion.li>
              ))}
            </AnimatePresence>
          )}
        </ul>

        <Reveal className="mt-16">
          <div className="flex flex-col items-start gap-5 rounded-[2rem] bg-tint p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <p className="font-display text-2xl">{t.products.emptyTitle}</p>
              <p className="mt-1 text-muted">{t.products.emptyBody}</p>
            </div>
            <LinkButton
              href={whatsappFor(t.whatsappFab.message)}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t.products.emptyCta}
            </LinkButton>
          </div>
        </Reveal>
      </div>

      <ProductViewer product={activeProduct} onClose={closeViewer} />
    </section>
  );
}

const SKELETON_CARDS = 8;

/**
 * Bundled pictures for the four categories the shop started with (by id, so they survive a rename), so
 * their tiles look right before the catalogue loads. A Map: an owner's id such as "constructor" must
 * never find something on Object.prototype.
 */
const BUILT_IN_COVERS = new Map<string, string>([
  ["kurti", coverKurti],
  ["dresses", coverDresses],
  ["undergarments", coverUndergarments],
  ["nightwear", coverNightwear],
]);

/**
 * A category's tile picture: the picture the owner uploaded for it, else its bundled cover, else the photo of
 * its first product that has one, else none.
 */
function categoryCover(category: CategoryDef, products: readonly Product[]): string | null {
  if (category.image) return category.image;
  const bundled = BUILT_IN_COVERS.get(category.id);
  if (bundled) return bundled;
  for (const product of products) {
    if (product.category !== category.id) continue;
    const photo = productPhoto(product);
    if (photo) return photo;
  }
  return null;
}

/**
 * The long category row's scroll state: whether there is more to either side (which arrows to show), and
 * a scroll by about a screenful for the arrows.
 */
function useTileRow(enabled: boolean, tileCount: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ atStart: true, atEnd: true });

  const update = useCallback(() => {
    const row = ref.current;
    if (!row) return;
    // A pixel of slack: zoomed pages report fractional scroll positions.
    const atStart = row.scrollLeft <= 1;
    const atEnd = row.scrollLeft + row.clientWidth >= row.scrollWidth - 1;
    setEnds((current) => (current.atStart === atStart && current.atEnd === atEnd ? current : { atStart, atEnd }));
  }, []);

  // Measure again when tiles come or go and when the window changes size (the row's width follows it).
  useEffect(() => {
    if (!enabled) return;
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [enabled, tileCount, update]);

  const scroll = useCallback((direction: 1 | -1) => {
    const row = ref.current;
    if (!row) return;
    const group = row.firstElementChild as HTMLElement | null;
    const tile = group?.firstElementChild as HTMLElement | null;
    const gap = group ? parseFloat(getComputedStyle(group).columnGap) || 0 : 0;
    const step = tile ? tile.offsetWidth + gap : row.clientWidth / 2;
    // Most of a screenful, keeping one tile from before in sight; scroll snapping lines the tiles up.
    row.scrollBy({ left: direction * Math.max(step, row.clientWidth - step), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, []);

  return { ref, update, scroll, ...ends };
}

/** A round previous/next button over the edge of the category row (from sm up; phones swipe). */
function RowArrow({ direction, label, onClick }: { direction: 1 | -1; label: string; onClick: () => void }) {
  const Icon = direction === 1 ? ChevronRight : ChevronLeft;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-paper text-ink shadow-lg shadow-ink/15 transition-colors hover:bg-tint sm:grid",
        direction === 1 ? "-right-3" : "-left-3"
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}

type CategoryTileProps = {
  label: string;
  /** Shown big on the placeholder when the category has no picture yet. */
  initial: string;
  count: number;
  cover: string | null;
  active: boolean;
  showCount: boolean;
  onSelect: () => void;
  /** Width from sm up (the grid sets it for up to five tiles; a swipeable row needs a fixed one). */
  className?: string;
};

/** A category filter shown as a photo card; the pink frame slides to the chosen one. */
function CategoryTile({ label, initial, count, cover, active, showCount, onSelect, className }: CategoryTileProps) {
  const { t } = useI18n();
  const zoom = cn("transition-transform duration-700 ease-out-soft", active ? "scale-[1.06]" : "group-hover:scale-[1.06]");
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn("group relative w-[7.25rem] shrink-0 snap-start text-left focus-visible:outline-none", className)}
    >
      <span
        className={cn(
          "relative block aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-tint shadow-sm shadow-ink/5 transition-shadow duration-500 sm:aspect-square",
          active ? "shadow-lg shadow-brand/25" : "group-hover:shadow-lg group-hover:shadow-brand/15"
        )}
      >
        {cover ? (
          <img
            src={cover}
            alt=""
            width={600}
            height={600}
            loading="lazy"
            decoding="async"
            className={cn("h-full w-full object-cover", zoom)}
          />
        ) : (
          // No picture yet: the brand tint, a stitched frame and the category's initial.
          <span aria-hidden="true" className={cn("relative grid h-full w-full place-items-center bg-tint pb-10", zoom)}>
            <span className="absolute inset-2.5 rounded-[1.15rem] border-2 border-dashed border-accent/40" />
            <span className="font-display text-6xl leading-none text-brand/45 sm:text-7xl">{initial}</span>
          </span>
        )}
        {/* Darkens the bottom so the white label stays readable on any photo. */}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-ink/80 via-ink/30 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
          <span className="block font-display text-[15px] leading-tight text-white sm:text-lg">{label}</span>
          {showCount && (
            <span className="mt-0.5 block text-xs font-medium text-white/80 sm:text-[13px]">{t.products.pieces(count)}</span>
          )}
        </span>
        {active && (
          <motion.span
            layoutId="category-frame"
            aria-hidden="true"
            transition={{ type: "spring", stiffness: 420, damping: 34 }}
            className="absolute inset-0 rounded-[1.5rem] ring-[3px] ring-inset ring-brand"
          />
        )}
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 rounded-[1.75rem] outline-accent group-focus-visible:outline-2"
      />
    </button>
  );
}

/** A quiet stand-in with the same footprint as ProductCard (photo, name and price, category, link). */
function SkeletonCard() {
  return (
    <li aria-hidden="true" className="motion-safe:animate-pulse">
      <div className="aspect-[4/5] rounded-[1.75rem] bg-tint" />
      <div className="mt-4 flex flex-col items-start gap-1.5 px-1 sm:flex-row sm:justify-between sm:gap-3">
        <div className="my-1 h-5 w-3/4 rounded-full bg-tint sm:h-6 sm:w-1/2" />
        <div className="h-7 w-14 shrink-0 rounded-full bg-tint" />
      </div>
      <div className="mt-1 h-4 w-1/3 rounded-full bg-tint" />
      <div className="mt-3 h-4 w-1/4 rounded-full bg-tint" />
    </li>
  );
}

type ProductCardProps = {
  product: Product;
  /** The category's name in the visitor's language. */
  categoryName: string;
  onOpen: (product: Product) => void;
};

function ProductCard({ product, categoryName, onOpen }: ProductCardProps) {
  const { t, L } = useI18n();
  const { mode, priceOf } = usePricing();
  const name = L(product.name);
  // Skip the badge when it would just repeat the category ("Hecho a mano" twice).
  const badge = product.badge && L(product.badge) !== categoryName ? L(product.badge) : null;
  const unit = priceOf(product);
  const wholesale = mode === "wholesale";
  const photo = productPhoto(product);
  const colorCount = product.colors?.length ?? 0;

  // The photo tilts toward the mouse (rotation only, driven by motion values: no re-render).
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 220, damping: 20 });
  const rotateY = useSpring(tiltY, { stiffness: 220, damping: 20 });

  const handleMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    tiltY.set(((event.clientX - box.left) / box.width - 0.5) * 12);
    tiltX.set(-((event.clientY - box.top) / box.height - 0.5) * 12);
  };
  const resetTilt = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <article
      className="group relative"
      onPointerMove={handleMove}
      onPointerLeave={resetTilt}
    >
      <motion.div
        style={{ rotateX, rotateY, transformPerspective: 900 }}
        className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-tint shadow-sm shadow-ink/5 transition-shadow duration-500 group-hover:shadow-xl group-hover:shadow-brand/15"
      >
        {photo ? (
          // The photo settles from a close zoom as the card arrives.
          <motion.div
            initial={{ scale: 1.25 }}
            whileInView={{ scale: 1 }}
            viewport={inViewOnce}
            transition={{ duration: 1.3, ease }}
            className="h-full w-full"
          >
            <img
              src={photo}
              alt={L(product.imageAlt)}
              width={720}
              height={900}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.06]"
            />
          </motion.div>
        ) : (
          <PhotoSoon className="absolute inset-0" />
        )}
        {badge && (
          <span className="absolute left-3 top-3 rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-brand shadow-sm">
            {badge}
          </span>
        )}
        {unit.discount !== undefined && (
          <span className="absolute right-3 top-3 rounded-full bg-brand px-2.5 py-1 text-[13px] font-bold text-white shadow-sm">
            <span aria-hidden="true">-{unit.discount}%</span>
            <span className="sr-only">{t.sale.offAria(unit.discount)}</span>
          </span>
        )}
      </motion.div>

      <div className="mt-4 flex flex-col items-start gap-1.5 px-1 sm:flex-row sm:justify-between sm:gap-3">
        <h3 className="font-display text-lg leading-snug sm:text-xl">
          {/* The whole card is clickable through this button's stretched hit area. */}
          <button
            type="button"
            onClick={() => onOpen(product)}
            aria-label={t.products.quickViewAria(name)}
            className="text-left after:absolute after:inset-0 after:rounded-[1.75rem] after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-accent"
          >
            {name}
          </button>
        </h3>
        {unit.price !== undefined && (
          <p className="shrink-0 rounded-full bg-tint px-3 py-0.5 font-bold text-brand">
            <Price unit={unit} perPiece={wholesale} />
          </p>
        )}
      </div>
      <p className="mt-1 px-1 text-sm text-muted">
        {categoryName}
        {colorCount > 1 && (
          <>
            <span aria-hidden="true"> · </span>
            <span className="sr-only">, </span>
            {t.products.colors(colorCount)}
          </>
        )}
      </p>
      {/* Wholesale price not set yet: asked on WhatsApp rather than showing nothing. */}
      {wholesale && unit.price === undefined && <p className="mt-1 px-1 text-sm font-medium text-brand">{t.mode.askPrice}</p>}
      <span className="mt-2 inline-block px-1 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 transition-colors group-hover:decoration-brand">
        {t.products.quickView}
      </span>
    </article>
  );
}
