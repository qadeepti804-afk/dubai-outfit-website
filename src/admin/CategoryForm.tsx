import { Info, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { DEFAULT_SIZES, LIMITS, SIZE_RULES, type CategoryDef, type Localized, type SizeRule } from "../lib/catalog";
import { categoryNameTaken } from "./helpers";
import { useAdminI18n } from "./i18n";
import type { SaveOutcome } from "./ProductForm";
import { btn, field, FieldError, Spinner } from "./ui";

export type CategoryValues = { name: Localized; sizes: SizeRule };

type Draft = { nameEs: string; nameEn: string; sizes: SizeRule };
type Errors = Partial<Record<"nameEs" | "nameEn", string>>;

type Props = {
  /** null = new category. */
  category: CategoryDef | null;
  /** Every category (kept up to date while the form is open), to refuse a name that is already used. */
  categories: CategoryDef[];
  /** Products in this category now, for the notes about sizes. */
  productCount: number;
  titleId: string;
  onSave: (values: CategoryValues) => Promise<SaveOutcome>;
  onRequestClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
};

function initialDraft(category: CategoryDef | null): Draft {
  if (!category) return { nameEs: "", nameEn: "", sizes: "required" };
  return {
    nameEs: category.name.es,
    // Hidden when it only repeats the Spanish fallback.
    nameEn: category.name.en !== category.name.es ? category.name.en : "",
    sizes: category.sizes,
  };
}

/** Name (Spanish, English optional) and size rule of one category. The id is made by the panel and never changes. */
export function CategoryForm({ category, categories, productCount, titleId, onSave, onRequestClose, onDirtyChange, onBusyChange }: Props) {
  const { t } = useAdminI18n();
  const uid = useId();
  const isNew = category === null;
  const initial = useMemo(() => initialDraft(category), [category]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (key === "nameEs" || key === "nameEn") setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const nameEs = draft.nameEs.trim();
    const nameEn = draft.nameEn.trim();
    if (!nameEs) next.nameEs = t.categoriesTab.form.nameRequired;
    else if (categoryNameTaken(categories, nameEs, category?.id)) next.nameEs = t.categoriesTab.form.nameTaken;
    if (nameEn && categoryNameTaken(categories, nameEn, category?.id)) next.nameEn = t.categoriesTab.form.nameTaken;
    return next;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const found = validate();
    setErrors(found);
    const firstInvalid = (["nameEs", "nameEn"] as const).find((key) => found[key]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${firstInvalid}`)}`)?.focus();
      return;
    }
    const nameEs = draft.nameEs.trim().replace(/\s+/g, " ");
    const nameEn = draft.nameEn.trim().replace(/\s+/g, " ") || nameEs;
    setBusy(true);
    const outcome = await onSave({ name: { es: nameEs, en: nameEn }, sizes: draft.sizes });
    if (outcome !== "ok") setBusy(false);
  };

  // What changing the size rule does to the products already in this category.
  const ruleChanged = !isNew && productCount > 0 && draft.sizes !== initial.sizes;
  const sizesNote = !ruleChanged
    ? null
    : draft.sizes === "none"
      ? t.categoriesTab.form.sizesNoneNote(productCount)
      : draft.sizes === "required"
        ? t.categoriesTab.form.sizesRequiredNote(DEFAULT_SIZES.join(" · "))
        : null;
  const hasErrors = Boolean(errors.nameEs || errors.nameEn);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6">
        <h2 id={titleId} className="flex-1 font-display text-[1.6rem] leading-tight text-ink">
          {isNew ? t.categoriesTab.form.addTitle : t.categoriesTab.form.editTitle}
        </h2>
        <button type="button" onClick={onRequestClose} disabled={busy} aria-label={t.close} className={btn.icon}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Fields */}
      <fieldset disabled={busy} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
        <div className="space-y-7">
          <div>
            <label htmlFor={`${uid}-nameEs`} className={field.label}>
              {t.categoriesTab.form.nameEs} <span className="font-normal text-muted">· {t.form.required}</span>
            </label>
            <input
              id={`${uid}-nameEs`}
              type="text"
              value={draft.nameEs}
              maxLength={LIMITS.categoryName}
              autoComplete="off"
              data-autofocus={isNew || undefined}
              placeholder={t.categoriesTab.form.namePlaceholder}
              onChange={(e) => set("nameEs", e.target.value)}
              aria-invalid={errors.nameEs ? true : undefined}
              aria-describedby={errors.nameEs ? `${uid}-nameEs-error` : undefined}
              className={field.input}
            />
            {errors.nameEs && <FieldError id={`${uid}-nameEs-error`}>{errors.nameEs}</FieldError>}
          </div>

          <div>
            <label htmlFor={`${uid}-nameEn`} className={field.label}>
              {t.categoriesTab.form.nameEn} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <input
              id={`${uid}-nameEn`}
              type="text"
              lang="en"
              value={draft.nameEn}
              maxLength={LIMITS.categoryName}
              autoComplete="off"
              placeholder={draft.nameEs.trim() || undefined}
              onChange={(e) => set("nameEn", e.target.value)}
              aria-invalid={errors.nameEn ? true : undefined}
              aria-describedby={`${uid}-nameEn-hint${errors.nameEn ? ` ${uid}-nameEn-error` : ""}`}
              className={field.input}
            />
            <p id={`${uid}-nameEn-hint`} className={field.hint}>
              {t.categoriesTab.form.nameEnHint}
            </p>
            {errors.nameEn && <FieldError id={`${uid}-nameEn-error`}>{errors.nameEn}</FieldError>}
          </div>

          <fieldset>
            <legend className={field.label}>{t.categoriesTab.form.sizes}</legend>
            <div className="space-y-2">
              {SIZE_RULES.map((rule) => (
                <label
                  key={rule}
                  className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 transition-[background-color,border-color] duration-200 hover:border-brand/40 has-[:checked]:border-ink has-[:checked]:bg-tint has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
                >
                  <input
                    type="radio"
                    name={`${uid}-sizes`}
                    value={rule}
                    checked={draft.sizes === rule}
                    onChange={() => set("sizes", rule)}
                    aria-describedby={`${uid}-rule-${rule}`}
                    className="mt-1 h-[18px] w-[18px] shrink-0 accent-ink focus-visible:outline-none"
                  />
                  <span className="min-w-0">
                    <span className="block text-[15px] font-bold text-ink">{t.sizeRules[rule].label}</span>
                    <span id={`${uid}-rule-${rule}`} className="block text-sm leading-snug text-muted">
                      {t.sizeRules[rule].hint}
                    </span>
                  </span>
                </label>
              ))}
            </div>
            {sizesNote && (
              <p className="mt-3 flex gap-2 rounded-2xl bg-tint px-4 py-3 text-sm leading-snug text-ink" role="status">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                {sizesNote}
              </p>
            )}
          </fieldset>
        </div>
      </fieldset>

      {/* Footer */}
      <div className="border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-7 sm:pb-6">
        {hasErrors && (
          <p className="mb-2 text-center text-sm font-bold text-brand-deep" role="alert">
            {t.form.fixErrors}
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onRequestClose} disabled={busy} className={`${btn.secondary} flex-1 sm:flex-none`}>
            {t.form.cancel}
          </button>
          <button type="submit" disabled={busy} className={`${btn.primary} flex-[2] sm:ml-auto sm:min-w-44 sm:flex-none`}>
            {busy && <Spinner />}
            <span aria-live="polite">{busy ? t.form.saving : t.form.save}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
