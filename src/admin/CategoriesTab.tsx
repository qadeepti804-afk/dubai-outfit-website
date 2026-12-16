import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { useId, useMemo, type ReactNode } from "react";
import { LIMITS, type CategoryDef, type Product } from "../lib/catalog";
import { ease } from "../lib/motion";
import { localText } from "./helpers";
import { useAdminI18n } from "./i18n";
import { btn, LoadState, PhoneBar } from "./ui";

type Props = {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
  categories: CategoryDef[];
  products: Product[];
  saving: boolean;
  /** "Saving…" line and the first-save note, shown under the title. */
  notice: ReactNode;
  onAdd: () => void;
  onEdit: (category: CategoryDef) => void;
  onDelete: (category: CategoryDef) => void;
  onMove: (index: number, delta: -1 | 1) => void;
};

/**
 * "Categorías": the owner's collections in shop order (the shop shows them as picture tiles), with the
 * number of products and the size rule of each. A category can only be deleted once it is empty, and
 * the last one never.
 */
export function CategoriesTab({ status, onRetry, categories, products, saving, notice, onAdd, onEdit, onDelete, onMove }: Props) {
  const { t, lang } = useAdminI18n();
  const uid = useId();
  const ready = status === "ready";
  const atLimit = categories.length >= LIMITS.maxCategories;

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const product of products) map.set(product.category, (map.get(product.category) ?? 0) + 1);
    return map;
  }, [products]);

  return (
    <>
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">{t.categoriesTab.title}</h1>
          {ready && <p className="mt-2 text-[15px] font-bold text-ink">{t.categoriesTab.count(categories.length)}</p>}
          <p className="text-[15px] text-muted">{t.categoriesTab.orderHint}</p>
        </div>
        <div className="hidden sm:block">
          <button type="button" onClick={onAdd} disabled={!ready || saving || atLimit} className={btn.brand}>
            <FolderPlus className="h-5 w-5" aria-hidden="true" />
            {t.categoriesTab.add}
          </button>
        </div>
      </div>

      {notice}

      {!ready && <LoadState status={status} onRetry={onRetry} />}

      {ready && atLimit && <p className="mb-4 text-sm font-bold text-brand-deep">{t.toast.categoryLimit(LIMITS.maxCategories)}</p>}

      {ready && (
        <ol className="space-y-3">
          <AnimatePresence initial={false}>
            {categories.map((category, index) => {
              const name = localText(category.name, lang);
              const other = lang === "es" ? category.name.en : category.name.es;
              const count = counts.get(category.id) ?? 0;
              const last = categories.length <= 1;
              const reason = count > 0 ? t.categoriesTab.removeBlocked(count) : last ? t.categoriesTab.removeLast : null;
              const reasonId = `${uid}-${category.id}-reason`;
              return (
                <motion.li
                  key={category.id}
                  layout="position"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease }}
                  className="rounded-3xl border border-line bg-white p-3 shadow-[0_1px_2px_rgba(62,21,38,0.04)] sm:p-4"
                >
                  <div className="flex items-start gap-3.5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-tint font-display text-xl text-brand-deep">
                      <span className="sr-only">{t.list.position(index + 1)}</span>
                      <span aria-hidden="true">{index + 1}</span>
                    </span>
                    <div className="min-w-0 flex-1 py-0.5">
                      <h2 className="font-display text-[1.2rem] leading-snug text-ink sm:text-[1.35rem]">{name}</h2>
                      {other && other !== name && (
                        <p lang={lang === "es" ? "en" : "es"} className="text-sm leading-snug text-muted">
                          {other}
                        </p>
                      )}
                      <p className="mt-1 text-sm leading-snug text-muted">
                        <span className="font-bold text-ink">{t.categoriesTab.products(count)}</span>
                        <span aria-hidden="true"> · </span>
                        {t.sizeRules[category.sizes].label}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                    <button
                      type="button"
                      onClick={() => onEdit(category)}
                      disabled={saving}
                      aria-label={t.categoriesTab.editLabel(name)}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-[0.97] disabled:opacity-50"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      {t.categoriesTab.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(category)}
                      disabled={saving || reason !== null}
                      aria-label={t.categoriesTab.removeLabel(name)}
                      aria-describedby={reason ? reasonId : undefined}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold text-brand-deep transition-[background-color,border-color,transform] hover:border-brand/40 hover:bg-tint active:scale-[0.97] disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      {t.categoriesTab.remove}
                    </button>
                    <div className="ml-auto flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onMove(index, -1)}
                        disabled={saving || index === 0}
                        aria-label={t.categoriesTab.moveUpLabel(name)}
                        className={btn.icon}
                      >
                        <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMove(index, 1)}
                        disabled={saving || index === categories.length - 1}
                        aria-label={t.categoriesTab.moveDownLabel(name)}
                        className={btn.icon}
                      >
                        <ArrowDown className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  {reason && (
                    <p id={reasonId} className="mt-2 text-sm leading-snug text-muted">
                      {reason}
                    </p>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}

      <PhoneBar>
        <button type="button" onClick={onAdd} disabled={!ready || saving || atLimit} className={`${btn.brand} h-[3.25rem] w-full text-base`}>
          <FolderPlus className="h-5 w-5" aria-hidden="true" />
          {t.categoriesTab.add}
        </button>
      </PhoneBar>
    </>
  );
}
