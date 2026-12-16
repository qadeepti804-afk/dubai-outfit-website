import { CircleAlert, CircleCheck, FolderPlus, X } from "lucide-react";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { LIMITS, type CategoryDef } from "../lib/catalog";
import { BULK_MAX_CHARS, planBulk, type BulkPlan, type BulkProblem } from "./bulk";
import { formatMoney, localText } from "./helpers";
import { useAdminI18n } from "./i18n";
import type { SaveOutcome } from "./ProductForm";
import { btn, field, Spinner } from "./ui";

type Props = {
  /** The catalogue's categories now (kept up to date while the sheet is open). */
  categories: CategoryDef[];
  /** Products in the catalogue now, for the 200-product limit. */
  productCount: number;
  titleId: string;
  /** Saves the plan's ready lines. On "ok" the panel closes the sheet unless some lines had problems. */
  onAdd: (plan: BulkPlan) => Promise<SaveOutcome>;
  onRequestClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
};

/**
 * "Agregar varios": one product per pasted line, with a live preview of what will be added (and what
 * will not, and why) before anything is saved.
 */
export function BulkAddSheet({ categories, productCount, titleId, onAdd, onRequestClose, onDirtyChange, onBusyChange }: Props) {
  const { t, lang } = useAdminI18n();
  const uid = useId();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  // A long paste re-plans after typing settles, so the text box never lags.
  const deferredText = useDeferredValue(text);
  const plan = useMemo(() => planBulk(deferredText, categories, productCount), [deferredText, categories, productCount]);
  const problemCount = plan.lines.length - plan.ready.length;

  const dirty = text.trim() !== "";
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => onBusyChange(busy), [busy, onBusyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    // Plan from the text as it is right now (the preview may be one keystroke behind).
    const current = planBulk(text, categories, productCount);
    if (current.ready.length === 0) {
      textRef.current?.focus();
      return;
    }
    setBusy(true);
    const outcome = await onAdd(current);
    setBusy(false);
    if (outcome === "ok" && current.ready.length < current.lines.length) {
      // Keep only the lines that were not added, so they can be fixed and added next.
      setText(current.lines.filter((line) => line.problems.length > 0).map((line) => line.raw).join("\n"));
      textRef.current?.focus();
    }
  };

  const problemText = (problem: BulkProblem): string => {
    const p = t.bulk.problems;
    switch (problem.kind) {
      case "name":
        return p.name;
      case "nameLong":
        return p.nameLong(LIMITS.name);
      case "category":
        return p.category;
      case "categoryLong":
        return p.categoryLong(LIMITS.categoryName);
      case "price":
        return p.price;
      case "wholesale":
        return p.wholesale;
      case "colorLong":
        return p.colorLong(LIMITS.color);
      case "tooManyColors":
        return p.tooManyColors(LIMITS.maxColors);
      case "columns":
        return p.columns;
      case "thousands":
        return p.thousands;
      case "wholesaleAbove":
        return p.wholesaleAbove;
      case "colorNumber":
        return p.colorNumber;
      case "categoryLimit":
        return p.categoryLimit(LIMITS.maxCategories);
      case "productLimit":
        return p.productLimit(LIMITS.maxProducts);
    }
  };

  const money = (price: number) => formatMoney(price, t.locale);

  return (
    <form onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6">
        <h2 id={titleId} className="flex-1 font-display text-[1.6rem] leading-tight text-ink">
          {t.bulk.title}
        </h2>
        <button type="button" onClick={onRequestClose} disabled={busy} aria-label={t.close} className={btn.icon}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <fieldset disabled={busy} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
        <div className="space-y-6">
          {/* How to write the lines */}
          <div id={`${uid}-help`} className="text-[15px] leading-relaxed text-ink">
            <p>{t.bulk.intro}</p>
            <p className="mt-2 rounded-2xl bg-tint px-4 py-2.5 font-mono text-sm font-bold text-brand-deep">{t.bulk.format}</p>
            {/* Not hidden under "Más ayuda": in Mexico "1,250" is the usual way to write a price, and here a comma starts a new column. */}
            <p className="mt-2 text-sm font-bold text-ink">{t.bulk.formatNote}</p>
            <p className="mt-1 text-sm text-muted">
              {t.bulk.exampleLabel} <span className="font-mono text-ink">{t.bulk.example}</span>
            </p>
          </div>
          <details className="group -mt-2 rounded-3xl border border-line bg-white/70 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-2.5 text-[15px] font-bold text-ink">
              <span>{t.bulk.help}</span>
              <span
                aria-hidden="true"
                className="grid h-8 w-8 place-items-center rounded-full bg-tint text-lg leading-none text-brand transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <ul className="list-disc space-y-1.5 px-5 pb-4 pl-10 text-sm leading-snug text-muted">
              {t.bulk.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </details>

          {/* The text */}
          <div>
            <label htmlFor={`${uid}-text`} className={field.label}>
              {t.bulk.textLabel}
            </label>
            <textarea
              ref={textRef}
              id={`${uid}-text`}
              value={text}
              rows={7}
              maxLength={BULK_MAX_CHARS}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={t.bulk.placeholder}
              data-autofocus
              onChange={(e) => setText(e.target.value)}
              aria-describedby={`${uid}-help ${uid}-summary`}
              className={`${field.input} min-h-40 resize-y font-mono text-[15px] leading-relaxed`}
            />
          </div>

          {/* Live preview */}
          <section aria-labelledby={`${uid}-preview`}>
            <h3 id={`${uid}-preview`} className="font-display text-[1.3rem] leading-tight text-ink">
              {t.bulk.preview}
            </h3>
            <p id={`${uid}-summary`} aria-live="polite" className="mt-1 text-[15px] font-bold text-ink">
              {plan.lines.length > 0 ? t.bulk.summary(plan.ready.length, problemCount) : ""}
            </p>
            {plan.lines.length === 0 && <p className="mt-1 text-[15px] text-muted">{t.bulk.previewEmpty}</p>}

            {plan.newCategories.length > 0 && (
              <p className="mt-3 flex gap-2.5 rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-snug text-ink">
                <FolderPlus className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                {t.bulk.newCategories(plan.newCategories.map((c) => c.name.es))}
              </p>
            )}

            {plan.lines.length > 0 && (
              <ol className="mt-3 space-y-2">
                {plan.lines.map((line) => {
                  const ok = line.problems.length === 0;
                  const categoryText = line.category ? localText(line.category.name, lang) : line.categoryText;
                  return (
                    <li
                      key={line.lineNumber}
                      className={`rounded-2xl border px-3.5 py-3 ${ok ? "border-line bg-white" : "border-brand-deep/30 bg-tint/70"}`}
                    >
                      <div className="flex items-start gap-2.5">
                        {ok ? (
                          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                        ) : (
                          <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-brand-deep" aria-hidden="true" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-baseline gap-x-2">
                            <span className="sr-only">{ok ? t.bulk.lineReady : t.bulk.lineProblems}:</span>
                            {line.name ? (
                              <span className="break-words font-bold text-ink">{line.name}</span>
                            ) : (
                              <span className="italic text-muted">{t.bulk.noName}</span>
                            )}
                            <span className="text-xs text-muted">{t.bulk.line(line.lineNumber)}</span>
                          </p>
                          <p className="mt-0.5 text-sm leading-snug text-muted">
                            {categoryText ? <span className="text-ink">{categoryText}</span> : <span className="italic">{t.bulk.noCategory}</span>}
                            {line.newCategory && categoryText && (
                              <span className="ml-1.5 inline-block rounded-full bg-accent/15 px-2 py-0.5 text-xs font-bold text-ink">
                                {t.bulk.newTag}
                              </span>
                            )}
                            <span aria-hidden="true"> · </span>
                            {line.price !== undefined ? money(line.price) : <span className="italic">{t.list.priceTbd}</span>}
                            {line.wholesalePrice !== undefined && (
                              <>
                                <span aria-hidden="true"> · </span>
                                {t.bulk.wholesale(money(line.wholesalePrice))}
                              </>
                            )}
                          </p>
                          {line.colors.length > 0 && <p className="mt-0.5 text-sm leading-snug text-muted">{t.list.colors(line.colors)}</p>}
                          {!ok && (
                            <ul className="mt-1.5 space-y-1">
                              {line.problems.map((problem) => (
                                <li key={problem.kind} className="text-sm font-bold leading-snug text-brand-deep">
                                  {problemText(problem)}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </fieldset>

      {/* Footer */}
      <div className="border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:px-7 sm:pb-6">
        <div className="flex gap-3">
          <button type="button" onClick={onRequestClose} disabled={busy} className={`${btn.secondary} flex-1 sm:flex-none`}>
            {t.form.cancel}
          </button>
          <button
            type="submit"
            disabled={busy || plan.ready.length === 0}
            className={`${btn.primary} flex-[2] sm:ml-auto sm:min-w-52 sm:flex-none`}
          >
            {busy && <Spinner />}
            <span aria-live="polite">{busy ? t.bulk.saving : t.bulk.submit(plan.ready.length)}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
