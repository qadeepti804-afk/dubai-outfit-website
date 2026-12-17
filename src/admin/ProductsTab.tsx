import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Home, ImageOff, ListPlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { productPhoto } from "../data/images";
import { offeredSizes, onHomePage, type CategoryDef, type Product } from "../lib/catalog";
import { ease } from "../lib/motion";
import { categoryLabel, formatMoney, localText, productMatches, searchTerms } from "./helpers";
import { useAdminI18n } from "./i18n";
import { btn, field, LoadState, PhoneBar } from "./ui";

type Props = {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
  products: Product[];
  categories: CategoryDef[];
  saving: boolean;
  /** "Saving…" line and the first-save note, shown under the title. */
  notice: ReactNode;
  onAdd: () => void;
  onAddMany: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  /** Turns "on the main page" on or off for one product (saved at once). */
  onToggleHome: (product: Product) => void;
  /** `index` is the product's place in the whole list. */
  onMove: (index: number, delta: -1 | 1) => void;
};

/** "Productos": the list in shop order, a search box, and the add buttons. */
export function ProductsTab({
  status,
  onRetry,
  products,
  categories,
  saving,
  notice,
  onAdd,
  onAddMany,
  onEdit,
  onDelete,
  onToggleHome,
  onMove,
}: Props) {
  const { t, lang } = useAdminI18n();
  const searchId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  const terms = searchTerms(query);
  const searching = terms.length > 0;
  const shown = useMemo(
    () => (terms.length > 0 ? products.filter((product) => productMatches(product, terms, categories)) : products),
    // terms is derived from query on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, categories, query]
  );
  /** Place in the whole list, for the number on the photo and the reorder buttons. */
  const places = useMemo(() => new Map(products.map((product, index) => [product.id, index])), [products]);

  const clearSearch = () => {
    setQuery("");
    searchRef.current?.focus();
  };

  const money = (price: number) => formatMoney(price, t.locale);
  const ready = status === "ready";

  return (
    <>
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">{t.list.title}</h1>
          {ready && (
            <p className="mt-2 text-[15px] font-bold text-ink">
              {t.list.count(products.length)}
              <span className="font-normal text-muted"> · {t.list.onHomeCount(products.filter(onHomePage).length)}</span>
            </p>
          )}
          <p className="text-[15px] text-muted">{t.list.orderHint}</p>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button type="button" onClick={onAddMany} disabled={!ready || saving} className={btn.secondary}>
            <ListPlus className="h-5 w-5 text-brand" aria-hidden="true" />
            {t.list.addMany}
          </button>
          <button type="button" onClick={onAdd} disabled={!ready || saving} className={btn.brand}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            {t.list.add}
          </button>
        </div>
      </div>

      {notice}

      {/* Search */}
      {ready && products.length > 0 && (
        <div className="mb-4">
          <label htmlFor={searchId} className="sr-only">
            {t.list.searchLabel}
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={searchRef}
              id={searchId}
              type="search"
              value={query}
              autoComplete="off"
              enterKeyHint="search"
              placeholder={t.list.searchPlaceholder}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              aria-describedby={searching ? `${searchId}-count` : undefined}
              className={`${field.input} pl-12 pr-12 [&::-webkit-search-cancel-button]:appearance-none`}
            />
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label={t.list.searchClear}
                className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-tint hover:text-ink"
              >
                <X className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
          </div>
          <p id={`${searchId}-count`} aria-live="polite" className="mt-2 min-h-5 text-sm leading-snug">
            {searching && (
              <>
                <span className="font-bold text-ink">{t.list.searchCount(shown.length, products.length)}</span>
                {shown.length > 1 && <span className="text-muted"> · {t.list.searchOrderHint}</span>}
              </>
            )}
          </p>
        </div>
      )}

      {/* List */}
      {!ready && <LoadState status={status} onRetry={onRetry} />}

      {ready && products.length === 0 && (
        <div className="rounded-3xl border border-dashed border-hero-deep bg-white/60 p-8 text-center text-[15px] text-muted">
          {t.list.empty}
        </div>
      )}

      {ready && products.length > 0 && searching && shown.length === 0 && (
        <div className="rounded-3xl border border-dashed border-hero-deep bg-white/60 p-8 text-center text-[15px] text-muted">
          <p>{t.list.searchEmpty(query.trim())}</p>
          <button type="button" onClick={clearSearch} className={`${btn.secondary} mt-4`}>
            <X className="h-4 w-4" aria-hidden="true" />
            {t.list.searchClear}
          </button>
        </div>
      )}

      {ready && shown.length > 0 && (
        <ol className="space-y-3">
          <AnimatePresence initial={false}>
            {shown.map((product) => {
              const index = places.get(product.id) ?? 0;
              const name = localText(product.name, lang);
              const photo = productPhoto(product);
              const sizes = offeredSizes(product, categories);
              return (
                <motion.li
                  key={product.id}
                  layout="position"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease }}
                  className="rounded-3xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(62,21,38,0.04)] sm:p-4"
                >
                  <div className="flex gap-4">
                    <div className="relative aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-2xl bg-tint sm:w-28">
                      {photo ? (
                        <img src={photo} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        // No photo yet (e.g. added with "Agregar varios"): the shop shows a "photo coming soon" frame.
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 border border-dashed border-hero-deep px-2 text-center text-brand/70">
                          <ImageOff className="h-6 w-6" aria-hidden="true" />
                          <span className="text-xs font-bold leading-tight">{t.list.noPhoto}</span>
                        </div>
                      )}
                      <span className="absolute left-1.5 top-1.5 grid h-7 min-w-7 place-items-center rounded-full bg-white/90 px-1.5 text-xs font-bold text-ink shadow-sm">
                        <span className="sr-only">{t.list.position(index + 1)}</span>
                        <span aria-hidden="true">{index + 1}</span>
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 py-1">
                      <h2 className="font-display text-[1.2rem] leading-snug text-ink sm:text-[1.35rem]">{name}</h2>
                      <p className="mt-1 text-[15px]">
                        {product.price !== undefined ? (
                          <span className="font-bold text-brand-deep">{money(product.price)}</span>
                        ) : (
                          <span className="italic text-muted">{t.list.priceTbd}</span>
                        )}
                      </p>
                      {product.wholesalePrice !== undefined && (
                        <p className="text-sm font-bold text-ink">{t.list.wholesale(money(product.wholesalePrice))}</p>
                      )}
                      <p className="mt-1 text-sm leading-snug text-muted">
                        {categoryLabel(categories, product.category, lang)}
                        {sizes.length > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            {sizes.join(" · ")}
                          </>
                        )}
                      </p>
                      {product.colors && product.colors.length > 0 && (
                        <p className="mt-0.5 text-sm leading-snug text-muted">{t.list.colors(product.colors)}</p>
                      )}
                      {product.badge && (
                        <span className="mt-2 inline-block rounded-full bg-tint px-2.5 py-0.5 text-xs font-bold text-brand-deep">
                          {localText(product.badge, lang)}
                        </span>
                      )}
                      {/* Quick switch: the owner picks what the main page shows without opening the form. */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={onHomePage(product)}
                        aria-label={t.list.homeSwitchLabel(name)}
                        onClick={() => onToggleHome(product)}
                        disabled={saving}
                        className={`mt-2 flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
                          onHomePage(product) ? "border-brand bg-tint text-brand-deep" : "border-line text-muted hover:border-brand/40"
                        }`}
                      >
                        <Home className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.list.homeSwitch}: {onHomePage(product) ? t.list.homeYes : t.list.homeNo}
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      disabled={saving}
                      aria-label={t.list.editLabel(name)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-[0.97] disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      {t.list.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      disabled={saving}
                      aria-label={t.list.removeLabel(name)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold text-brand-deep transition-[background-color,border-color,transform] hover:border-brand/40 hover:bg-tint active:scale-[0.97] disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {t.list.remove}
                    </button>
                    {/* The order is the shop's order; moving within a filtered list would be confusing. */}
                    {!searching && (
                      <div className="ml-auto flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onMove(index, -1)}
                          disabled={saving || index === 0}
                          aria-label={t.list.moveUpLabel(name)}
                          className={btn.icon}
                        >
                          <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(index, 1)}
                          disabled={saving || index === products.length - 1}
                          aria-label={t.list.moveDownLabel(name)}
                          className={btn.icon}
                        >
                          <ArrowDown className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}

      <PhoneBar>
        <button
          type="button"
          onClick={onAddMany}
          disabled={!ready || saving}
          aria-label={t.list.addManyLabel}
          className={`${btn.secondary} h-[3.25rem] shrink-0 px-4 text-base`}
        >
          <ListPlus className="h-5 w-5 text-brand" aria-hidden="true" />
          {t.list.addManyShort}
        </button>
        <button type="button" onClick={onAdd} disabled={!ready || saving} className={`${btn.brand} h-[3.25rem] flex-1 text-base`}>
          <Plus className="h-5 w-5" aria-hidden="true" />
          {t.list.add}
        </button>
      </PhoneBar>
    </>
  );
}
