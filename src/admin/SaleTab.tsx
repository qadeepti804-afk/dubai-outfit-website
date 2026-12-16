import { CalendarClock, Copy, Flame, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { LIMITS, sanitizeSale, type Sale } from "../lib/catalog";
import { saleIsLive, saleTimeLeft, splitDuration } from "../lib/pricing";
import { copyText, localText, sameSale } from "./helpers";
import { useAdminI18n } from "./i18n";
import type { SaveOutcome } from "./ProductForm";
import { useToast } from "./Toast";
import { btn, field, FieldError, LoadState, PhoneBar, Spinner } from "./ui";

type Props = {
  status: "loading" | "error" | "ready";
  onRetry: () => void;
  /** The saved sale (what customers see); null = never set up. */
  sale: Sale | null;
  saving: boolean;
  /** The tab is on screen (countdowns only tick then). */
  visible: boolean;
  /** "Saving…" line and the first-save note, shown under the title. */
  notice: ReactNode;
  /** `original` is the saved sale the form was based on, so a change made elsewhere is never overwritten. */
  onSave: (sale: Sale, original: Sale | null) => Promise<SaveOutcome>;
  onDirtyChange: (dirty: boolean) => void;
  /** Changes when the panel wants the form rebuilt from the saved sale (it changed elsewhere). */
  formKey: number;
};

/** "Promoción": the flash sale editor, its status in the shop, a banner preview and a WhatsApp message. */
export function SaleTab({ status, onRetry, sale, saving, visible, notice, onSave, onDirtyChange, formKey }: Props) {
  const { t } = useAdminI18n();
  return (
    <>
      <div>
        <h1 className="font-display text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">{t.sale.title}</h1>
        <p className="mt-2 text-[15px] text-muted">{t.sale.intro}</p>
      </div>
      {notice}
      {status === "ready" ? (
        <SaleForm key={formKey} sale={sale} saving={saving} visible={visible} onSave={onSave} onDirtyChange={onDirtyChange} />
      ) : (
        <LoadState status={status} onRetry={onRetry} />
      )}
    </>
  );
}

type Draft = { active: boolean; titleEs: string; titleEn: string; discount: string; endsAt: string };
type Errors = Partial<Record<"discount" | "endsAt", string>>;

const pad = (n: number) => String(n).padStart(2, "0");

/** A time as the value of <input type="datetime-local"> ("2026-12-24T10:00"), in this device's time zone. */
function toLocalInput(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * The owner's local date and time → milliseconds; NaN when invalid. Parsed by hand: some browsers read a
 * date-time without a zone as UTC instead of local time.
 */
function fromLocalInput(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!match) return Number.NaN;
  const [, y, mo, d, h, mi, s = "0"] = match;
  const date = new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s));
  return date.getMonth() === Number(mo) - 1 ? date.getTime() : Number.NaN;
}

function initialDraft(sale: Sale | null): Draft {
  if (!sale) return { active: false, titleEs: "", titleEn: "", discount: "20", endsAt: "" };
  return {
    active: sale.active,
    titleEs: sale.title.es,
    // Hidden when it only repeats the Spanish fallback.
    titleEn: sale.title.en !== sale.title.es ? sale.title.en : "",
    discount: String(sale.discount),
    endsAt: sale.endsAt ? toLocalInput(Date.parse(sale.endsAt)) : "",
  };
}

/** Whole percent 1–90, or null. */
function parseDiscount(raw: string): number | null {
  const value = raw.replace(/[\s%-]/g, "");
  if (!/^\d{1,2}$/.test(value)) return null;
  const n = Number(value);
  return n >= LIMITS.minDiscount && n <= LIMITS.maxDiscount ? n : null;
}

/** The current time, refreshed every second while `tick` is true (a countdown is on screen). */
function useNow(tick: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    if (!tick) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [tick]);
  return now;
}

function SaleForm({
  sale,
  saving,
  visible,
  onSave,
  onDirtyChange,
}: Pick<Props, "sale" | "saving" | "visible" | "onSave" | "onDirtyChange">) {
  const { t, lang } = useAdminI18n();
  const { showToast } = useToast();
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const endsAtRef = useRef<HTMLInputElement>(null);
  /**
   * The end field holds a half-typed date (e.g. a date without its time on a computer). Its value is then ""
   * like an empty field, which would quietly mean "no end date" and publish a sale that never ends.
   */
  const [endsAtPartial, setEndsAtPartial] = useState(false);
  const endsAtIsPartial = () => Boolean(endsAtRef.current?.validity.badInput);

  /** The saved sale this draft was started from. */
  const [base, setBase] = useState<Sale | null>(sale);
  const initial = useMemo(() => initialDraft(base), [base]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  // A save elsewhere in the panel (or a reload after a conflict) brought a different saved sale: follow it
  // while nothing is being edited here. With unsaved changes the draft stays; saving it is then refused by
  // the panel, which rebuilds this form from the latest sale.
  useEffect(() => {
    if (sameSale(sale, base) || dirty) return;
    setBase(sale);
    setDraft(initialDraft(sale));
    // Only when the saved sale changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sale]);

  const draftEnd = draft.endsAt ? fromLocalInput(draft.endsAt) : Number.NaN;
  const now = useNow(visible && (Boolean(sale?.endsAt) || Number.isFinite(draftEnd)));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (key === "discount") setErrors((e) => ({ ...e, discount: undefined }));
    // A past end date is only a problem while the switch is on.
    if (key === "endsAt" || key === "active") setErrors((e) => ({ ...e, endsAt: undefined }));
  };

  const validate = (time: number): Errors => {
    const next: Errors = {};
    if (parseDiscount(draft.discount) === null) next.discount = t.sale.discountInvalid;
    if (endsAtIsPartial()) next.endsAt = t.sale.endsAtInvalid;
    else if (draft.endsAt) {
      const end = fromLocalInput(draft.endsAt);
      if (!Number.isFinite(end)) next.endsAt = t.sale.endsAtInvalid;
      // Switching on a sale that is already over would show nothing; switching an ended sale off is fine.
      else if (draft.active && end <= time) next.endsAt = t.sale.endsAtPast;
    }
    return next;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || saving || !dirty) return;
    setEndsAtPartial(endsAtIsPartial());
    const found = validate(Date.now());
    setErrors(found);
    const firstInvalid = (["discount", "endsAt"] as const).find((key) => found[key]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${firstInvalid}`)}`)?.focus();
      return;
    }
    const titleEs = draft.titleEs.trim();
    const checked = sanitizeSale({
      active: draft.active,
      title: { es: titleEs, en: draft.titleEn.trim() || titleEs },
      discount: parseDiscount(draft.discount),
      endsAt: draft.endsAt ? new Date(fromLocalInput(draft.endsAt)).toISOString() : undefined,
    });
    if (!checked.ok || !checked.value) {
      setErrors({ discount: t.sale.discountInvalid });
      return;
    }
    const next = checked.value;
    setBusy(true);
    const outcome = await onSave(next, base);
    setBusy(false);
    if (outcome === "ok") {
      // The form now starts from what was saved (trimmed texts, the exact end time).
      setBase(next);
      setDraft(initialDraft(next));
    }
  };

  /* ── what the shop shows now (the saved sale) ── */
  // Read before saleIsLive: its type guard would narrow `sale` to nothing in the "not live" branch.
  const savedEnd = sale?.endsAt ? Date.parse(sale.endsAt) : null;
  const live = saleIsLive(sale, now);
  const left = saleTimeLeft(sale, now);
  const ended = Boolean(sale?.active && savedEnd !== null && savedEnd <= now);
  const fullDate = (time: number) =>
    new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(time);
  const statusText = live
    ? left === null
      ? t.sale.statusLiveNoEnd
      : (() => {
          const { days, hours, minutes } = splitDuration(left);
          return t.sale.statusLive(t.sale.left(days, hours, minutes));
        })()
    : ended && savedEnd !== null
      ? t.sale.statusEnded(fullDate(savedEnd))
      : t.sale.statusOff;

  /* ── banner preview (the draft, as it would look once saved) ── */
  const previewDiscount = parseDiscount(draft.discount);
  const previewTitle =
    (lang === "en" ? draft.titleEn.trim() || draft.titleEs.trim() : draft.titleEs.trim()) || t.sale.bannerGeneric;
  const previewEnded = Number.isFinite(draftEnd) && draftEnd <= now;
  const countdown = (() => {
    if (!Number.isFinite(draftEnd) || previewEnded) return null;
    const { days, hours, minutes, seconds } = splitDuration(draftEnd - now);
    return `${pad(days)}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`;
  })();
  const previewShown = draft.active && !previewEnded;

  /* ── WhatsApp message (the saved sale, only while it is live) ── */
  const message = (() => {
    if (!live || !sale) return null;
    let until: string | null = null;
    if (sale.endsAt) {
      const end = new Date(Date.parse(sale.endsAt));
      // Ending at midnight means the day before was the last full day ("hasta el 24", not "hasta el 25").
      if (end.getHours() === 0 && end.getMinutes() === 0) end.setMinutes(-1);
      until = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long" }).format(end);
    }
    return t.sale.message(localText(sale.title, lang) || t.sale.bannerGeneric, sale.discount, until);
  })();

  const copyMessage = async () => {
    if (!message) return;
    const copied = await copyText(message);
    showToast(copied ? "success" : "error", copied ? t.sale.copied : t.sale.copyFailed);
  };

  const saveLabel = busy ? t.sale.saving : t.sale.save;

  return (
    <div className="space-y-5">
      {/* Status in the shop */}
      <section aria-labelledby={`${uid}-status`} className="rounded-3xl border border-line bg-white p-4 sm:p-5">
        <h2 id={`${uid}-status`} className="text-sm font-bold uppercase tracking-[0.12em] text-muted">
          {t.sale.statusLabel}
        </h2>
        <p className="mt-2 flex items-center gap-2.5 text-[1.05rem] font-bold text-ink">
          <span
            aria-hidden="true"
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${live ? "bg-accent motion-safe:animate-pulse" : ended ? "bg-brand-deep" : "bg-line"}`}
          />
          {statusText}
        </p>
        {ended && <p className="mt-1 text-sm text-muted">{t.sale.endedHint}</p>}
      </section>

      {/* Editor */}
      <form ref={formRef} onSubmit={submit} noValidate className="rounded-3xl border border-line bg-white p-4 sm:p-6">
        <fieldset disabled={busy} className="space-y-7">
          {/* On / off */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p id={`${uid}-switch-label`} className="text-[15px] font-bold text-ink">
                {t.sale.switchLabel}
              </p>
              <p id={`${uid}-switch-hint`} className={field.hint}>
                {t.sale.switchHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.active}
              aria-labelledby={`${uid}-switch-label`}
              aria-describedby={`${uid}-switch-hint`}
              onClick={() => set("active", !draft.active)}
              className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full py-1 pl-3 pr-1 text-sm font-bold text-ink transition-colors hover:bg-tint"
            >
              <span aria-hidden="true">{draft.active ? t.sale.on : t.sale.off}</span>
              <span
                aria-hidden="true"
                className={`relative h-8 w-14 rounded-full transition-colors duration-200 motion-reduce:transition-none ${draft.active ? "bg-brand" : "bg-line"}`}
              >
                <span
                  className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
                    draft.active ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Title */}
          <div>
            <label htmlFor={`${uid}-titleEs`} className={field.label}>
              {t.sale.titleEs} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <input
              id={`${uid}-titleEs`}
              type="text"
              value={draft.titleEs}
              maxLength={LIMITS.saleTitle}
              autoComplete="off"
              placeholder={t.sale.titlePlaceholder}
              onChange={(e) => set("titleEs", e.target.value)}
              aria-describedby={`${uid}-titleEs-hint`}
              className={field.input}
            />
            <p id={`${uid}-titleEs-hint`} className={field.hint}>
              {t.sale.titleHint}
            </p>
          </div>
          <div>
            <label htmlFor={`${uid}-titleEn`} className={field.label}>
              {t.sale.titleEn} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <input
              id={`${uid}-titleEn`}
              type="text"
              lang="en"
              value={draft.titleEn}
              maxLength={LIMITS.saleTitle}
              autoComplete="off"
              placeholder={draft.titleEs.trim() || t.sale.titleEnPlaceholder}
              onChange={(e) => set("titleEn", e.target.value)}
              className={field.input}
            />
          </div>

          {/* Discount */}
          <div>
            <label htmlFor={`${uid}-discount`} className={field.label}>
              {t.sale.discount} <span className="font-normal text-muted">· {t.form.required}</span>
            </label>
            <div className="relative max-w-[9rem]">
              <input
                id={`${uid}-discount`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={draft.discount}
                maxLength={3}
                placeholder="20"
                onChange={(e) => set("discount", e.target.value)}
                aria-invalid={errors.discount ? true : undefined}
                aria-describedby={`${uid}-discount-hint${errors.discount ? ` ${uid}-discount-error` : ""}`}
                className={`${field.input} pr-10`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 font-bold text-muted" aria-hidden="true">
                %
              </span>
            </div>
            <p id={`${uid}-discount-hint`} className={field.hint}>
              {t.sale.discountHint}
            </p>
            {errors.discount && <FieldError id={`${uid}-discount-error`}>{errors.discount}</FieldError>}
          </div>

          {/* End date and time (optional, the owner's local time) */}
          <div>
            <label htmlFor={`${uid}-endsAt`} className={field.label}>
              {t.sale.endsAt} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full max-w-[17rem]">
                <CalendarClock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-brand" aria-hidden="true" />
                <input
                  ref={endsAtRef}
                  id={`${uid}-endsAt`}
                  type="datetime-local"
                  value={draft.endsAt}
                  min={toLocalInput(now)}
                  onChange={(e) => {
                    set("endsAt", e.target.value);
                    setEndsAtPartial(e.target.validity.badInput);
                  }}
                  // Typing into an empty field fires no change until the date is complete: check when leaving it.
                  onBlur={(e) => {
                    const partial = e.target.validity.badInput;
                    const emptied = !partial && e.target.value === "";
                    setEndsAtPartial(partial);
                    // Erasing every typed part fires no change either: drop the "not valid" message then.
                    if (partial) setErrors((er) => ({ ...er, endsAt: t.sale.endsAtInvalid }));
                    else if (emptied) setErrors((er) => (er.endsAt === t.sale.endsAtInvalid ? { ...er, endsAt: undefined } : er));
                  }}
                  aria-invalid={errors.endsAt ? true : undefined}
                  aria-describedby={`${uid}-endsAt-hint${errors.endsAt ? ` ${uid}-endsAt-error` : ""}`}
                  className={`${field.input} min-h-12 pl-12`}
                />
              </div>
              {(draft.endsAt || endsAtPartial) && (
                <button
                  type="button"
                  onClick={() => {
                    // The value is already "" for a half-typed date, so React would leave its typed parts on screen.
                    if (endsAtRef.current) endsAtRef.current.value = "";
                    setEndsAtPartial(false);
                    set("endsAt", "");
                  }}
                  className={`${btn.ghost} min-h-11 px-4 text-sm`}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  {t.sale.endsAtClear}
                </button>
              )}
            </div>
            <p id={`${uid}-endsAt-hint`} className={field.hint}>
              {t.sale.endsAtHint}
            </p>
            {errors.endsAt && <FieldError id={`${uid}-endsAt-error`}>{errors.endsAt}</FieldError>}
          </div>

          {/* Save (phones: in the bottom bar) */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5">
            {dirty && <p className="mr-auto text-sm font-bold text-brand-deep">{t.sale.unsaved}</p>}
            <button type="submit" disabled={!dirty || saving || busy} className={`${btn.primary} hidden min-w-48 sm:inline-flex`}>
              {busy && <Spinner />}
              {saveLabel}
            </button>
          </div>
        </fieldset>

        <PhoneBar>
          <button type="submit" disabled={!dirty || saving || busy} className={`${btn.primary} h-[3.25rem] w-full text-base`}>
            {busy && <Spinner />}
            <span aria-live="polite">{saveLabel}</span>
          </button>
        </PhoneBar>
      </form>

      {/* Banner preview */}
      <section aria-labelledby={`${uid}-preview`} className="rounded-3xl border border-line bg-white p-4 sm:p-6">
        <h2 id={`${uid}-preview`} className="font-display text-[1.3rem] leading-tight text-ink">
          {t.sale.preview}
        </h2>
        <div
          className={`mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-2xl bg-brand-deep px-4 py-2.5 text-center text-sm font-bold text-white transition-opacity ${
            previewShown ? "" : "opacity-40"
          }`}
        >
          <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="rounded-full bg-white px-2 py-0.5 text-xs text-brand-deep">-{previewDiscount ?? "–"}%</span>
          <span>{previewTitle}</span>
          {countdown && (
            <span className="font-normal">
              <span aria-hidden="true">· </span>
              {t.sale.bannerEnds} <span className="font-bold tabular-nums">{countdown}</span>
            </span>
          )}
        </div>
        {!draft.active && <p className="mt-2 text-sm text-muted">{t.sale.previewOff}</p>}
        {draft.active && previewEnded && <p className="mt-2 text-sm text-muted">{t.sale.previewEnded}</p>}
      </section>

      {/* WhatsApp message */}
      <section aria-labelledby={`${uid}-whatsapp`} className="rounded-3xl border border-line bg-white p-4 sm:p-6">
        <h2 id={`${uid}-whatsapp`} className="font-display text-[1.3rem] leading-tight text-ink">
          {t.sale.whatsapp}
        </h2>
        <p className="mt-1 text-sm text-muted">{message ? t.sale.whatsappHint : t.sale.whatsappDisabled}</p>
        {message && (
          <p className="mt-3 select-all whitespace-pre-wrap break-words rounded-2xl bg-tint px-4 py-3 text-[15px] leading-relaxed text-ink">
            {message}
          </p>
        )}
        <button type="button" onClick={() => void copyMessage()} disabled={!message} className={`${btn.secondary} mt-4 w-full sm:w-auto`}>
          <Copy className="h-4 w-4 text-brand" aria-hidden="true" />
          {t.sale.copy}
        </button>
      </section>
    </div>
  );
}
