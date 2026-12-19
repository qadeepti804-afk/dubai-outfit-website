import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useCatalog } from "../context/CatalogContext";
import { useI18n } from "../i18n/context";
import { findCategory, type Product } from "../lib/catalog";
import { ease, inViewOnce } from "../lib/motion";
import { collectionPath } from "../lib/router";
import { LinkButton } from "./ui/Button";
import { SectionTitle } from "./ui/SectionTitle";
import ProductViewer from "./ProductViewer";
import { AskOnWhatsApp, CollectionTiles, ModeSwitchBlock, ProductCard, SkeletonCard, useCategoryNames } from "./Products";

/**
 * One collection on its own page (/coleccion/<category id>): every piece of that category in a grid, then the
 * other collections. Same cards, viewer and bag as the home page.
 */
export default function CollectionPage({ id }: { id: string }) {
  const { t, L } = useI18n();
  const { products, categories, ready } = useCatalog();
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const closeViewer = useCallback(() => setActiveProduct(null), []);
  const categoryNames = useCategoryNames();

  const category = findCategory(categories, id);
  const name = category ? L(category.name) : "";
  const pieces = useMemo(() => products.filter((product) => product.category === id), [products, id]);

  // The browser tab, the search snippet and the canonical address follow the collection; the home page's
  // values come back when leaving. (I18nProvider leaves them alone on collection pages.)
  useEffect(() => {
    if (!name) return;
    const description = document.querySelector('meta[name="description"]');
    const canonical = document.querySelector('link[rel="canonical"]');
    document.title = t.collection.metaTitle(name);
    description?.setAttribute("content", t.collection.metaDescription(name));
    canonical?.setAttribute("href", `https://dubaioutfits.net${collectionPath(id)}`);
    return () => {
      document.title = t.meta.title;
      description?.setAttribute("content", t.meta.description);
      canonical?.setAttribute("href", "https://dubaioutfits.net/");
    };
  }, [id, name, t]);

  // The catalogue has loaded and this collection is not in it (deleted, renamed id, mistyped link).
  if (ready && !category) {
    return (
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl sm:text-5xl">{t.collection.notFoundTitle}</h1>
          <p className="mt-4 text-lg text-muted">{t.collection.notFoundBody}</p>
          <LinkButton href="/#coleccion" className="mt-8">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.collection.back}
          </LinkButton>
        </div>
        <div className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
          <CollectionTiles />
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="collection-title" className="pb-16 pt-8 sm:pb-24 sm:pt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label={t.collection.breadcrumb} className="mb-8 text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a href="/#coleccion" className="underline-offset-4 transition-colors hover:text-ink hover:underline">
                {t.collection.home}
              </a>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="font-bold text-ink">
              {name || "…"}
            </li>
          </ol>
        </nav>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionTitle
            as="h1"
            id="collection-title"
            title={name || " "}
            description={ready ? t.products.pieces(pieces.length) : " "}
          />
          <ModeSwitchBlock />
        </div>

        <ul
          aria-label={name}
          aria-busy={!ready}
          className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4"
        >
          {!ready && Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)}
          {ready &&
            pieces.map((product, i) => (
              <motion.li
                key={product.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={inViewOnce}
                transition={{ duration: 0.75, ease, delay: (i % 4) * 0.08 }}
              >
                <ProductCard product={product} categoryName={categoryNames.get(product.category) ?? ""} onOpen={setActiveProduct} />
              </motion.li>
            ))}
        </ul>

        <AskOnWhatsApp className="mt-16" />

        <div className="mt-16">
          <h2 className="font-display text-2xl sm:text-[1.75rem]">{t.collection.others}</h2>
          <CollectionTiles className="mt-6" exclude={id} />
          <a
            href="/#coleccion"
            className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-brand underline decoration-brand/30 underline-offset-4 transition-colors hover:decoration-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.collection.back}
          </a>
        </div>
      </div>

      <ProductViewer product={activeProduct} onClose={closeViewer} />
    </section>
  );
}
