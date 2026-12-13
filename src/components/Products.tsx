import { useCallback, useMemo, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { MessageCircle } from "lucide-react";
import { useCatalog } from "../context/CatalogContext";
import { categories, whatsappFor, type Category, type Product } from "../data/content";
import { productPhoto } from "../data/images";
import { useI18n } from "../i18n/context";
import { ease, inViewOnce, prefersReducedMotion } from "../lib/motion";
import { formatPrice } from "../lib/order";
import { cn } from "../utils/cn";
import { LinkButton } from "./ui/Button";
import { Reveal } from "./ui/Reveal";
import { SectionTitle } from "./ui/SectionTitle";
import ProductViewer from "./ProductViewer";

export default function Products() {
  const { t } = useI18n();
  const { products, ready } = useCatalog();
  const [filter, setFilter] = useState<Category>("Todas");
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const closeViewer = useCallback(() => setActiveProduct(null), []);

  const visible = useMemo(
    () => (filter === "Todas" ? products : products.filter((product) => product.category === filter)),
    [filter, products]
  );

  return (
    <section id="coleccion" aria-labelledby="coleccion-title" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle id="coleccion-title" title={t.products.eyebrow} description={t.products.description} />

          <Reveal delay={0.3} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            <div role="group" aria-label={t.a11y.filterBy} className="inline-flex gap-1 rounded-full bg-tint p-1.5">
              {categories.map((category) => {
                const active = category === filter;
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(category)}
                    className={cn(
                      "relative isolate shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[15px] font-medium transition-colors duration-300",
                      active ? "text-white" : "text-muted hover:text-ink"
                    )}
                  >
                    {active && (
                      // The pink pill slides from tab to tab.
                      <motion.span
                        layoutId="filter-pill"
                        aria-hidden="true"
                        transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        className="absolute inset-0 -z-10 rounded-full bg-brand shadow-md shadow-brand/30"
                      />
                    )}
                    {t.products.filters[category]}
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>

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
                  <ProductCard product={product} onOpen={setActiveProduct} />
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

function ProductCard({ product, onOpen }: { product: Product; onOpen: (product: Product) => void }) {
  const { t, L } = useI18n();
  const name = L(product.name);
  const category = t.products.filters[product.category];
  // Skip the badge when it would just repeat the category ("Hecho a mano" twice).
  const badge = product.badge && L(product.badge) !== category ? L(product.badge) : null;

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
        {/* The photo settles from a close zoom as the card arrives. */}
        <motion.div
          initial={{ scale: 1.25 }}
          whileInView={{ scale: 1 }}
          viewport={inViewOnce}
          transition={{ duration: 1.3, ease }}
          className="h-full w-full"
        >
          <img
            src={productPhoto(product)}
            alt={L(product.imageAlt)}
            width={720}
            height={900}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.06]"
          />
        </motion.div>
        {badge && (
          <span className="absolute left-3 top-3 rounded-full bg-paper px-3 py-1 text-[13px] font-bold text-brand shadow-sm">
            {badge}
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
        {product.price !== undefined && (
          <p className="shrink-0 rounded-full bg-tint px-3 py-0.5 font-bold text-brand">{formatPrice(product.price, t.locale)}</p>
        )}
      </div>
      <p className="mt-1 px-1 text-sm text-muted">{category}</p>
      <span className="mt-2 inline-block px-1 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 transition-colors group-hover:decoration-brand">
        {t.products.quickView}
      </span>
    </article>
  );
}
