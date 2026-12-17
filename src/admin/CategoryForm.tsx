import { Camera, ImagePlus, Info, Trash2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { DEFAULT_SIZES, LIMITS, SIZE_RULES, type CategoryDef, type Localized, type SizeRule } from "../lib/catalog";
import { uploadPhoto } from "./api";
import { categoryNameTaken } from "./helpers";
import { PhotoError, preparePhoto } from "./image";
import { useAdminI18n } from "./i18n";
import type { SaveOutcome } from "./ProductForm";
import { btn, field, FieldError, Spinner } from "./ui";

/** image: the category's own tile picture ("" = none: the shop uses its built-in cover or first product photo). */
export type CategoryValues = { name: Localized; sizes: SizeRule; image: string };

type Draft = { nameEs: string; nameEn: string; sizes: SizeRule };
type Errors = Partial<Record<"nameEs" | "nameEn" | "picture", string>>;

type Props = {
  /** null = new category. */
  category: CategoryDef | null;
  /** Every category (kept up to date while the form is open), to refuse a name that is already used. */
  categories: CategoryDef[];
  /** Products in this category now, for the notes about sizes. */
  productCount: number;
  titleId: string;
  onSave: (values: CategoryValues) => Promise<SaveOutcome>;
  /** Upload failures (session ended, network…) are reported by the panel. */
  onUploadError: (error: unknown) => void;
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
export function CategoryForm({
  category,
  categories,
  productCount,
  titleId,
  onSave,
  onUploadError,
  onRequestClose,
  onDirtyChange,
  onBusyChange,
}: Props) {
  const { t } = useAdminI18n();
  const uid = useId();
  const isNew = category === null;
  const initial = useMemo(() => initialDraft(category), [category]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // The picture: a newly chosen one (prepared on the phone, uploaded on Save), or the saved one, or none.
  const [picture, setPicture] = useState<{ blob: Blob; preview: string } | null>(null);
  const [pictureRemoved, setPictureRemoved] = useState(false);
  /** The server reported that the saved picture no longer exists. */
  const [pictureGone, setPictureGone] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  /** URL of the new picture once uploaded, so a retried save does not upload it twice. */
  const uploadedUrl = useRef<string | null>(null);
  const savedPicture = category?.image ?? "";

  useEffect(() => {
    if (!picture) return;
    return () => URL.revokeObjectURL(picture.preview);
  }, [picture]);

  const dirty = picture !== null || (pictureRemoved && savedPicture !== "") || JSON.stringify(draft) !== JSON.stringify(initial);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => onBusyChange(busy || preparing), [busy, preparing, onBusyChange]);

  const onPickPicture = async (file: File | undefined) => {
    if (!file) return;
    setPreparing(true);
    setErrors((e) => ({ ...e, picture: undefined }));
    try {
      const prepared = await preparePhoto(file);
      uploadedUrl.current = null;
      setPicture({ blob: prepared.blob, preview: URL.createObjectURL(prepared.blob) });
      setPictureRemoved(false);
    } catch (err) {
      setErrors((e) => ({
        ...e,
        picture: err instanceof PhotoError && err.reason === "too_big" ? t.form.photoTooBig : t.form.photoError,
      }));
    } finally {
      setPreparing(false);
    }
  };

  const removePicture = () => {
    setPicture(null);
    uploadedUrl.current = null;
    setPictureRemoved(true);
    setErrors((e) => ({ ...e, picture: undefined }));
  };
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
    let image = pictureGone || pictureRemoved ? "" : savedPicture;
    if (picture) {
      if (!uploadedUrl.current) {
        setUploadPct(0);
        try {
          uploadedUrl.current = await uploadPhoto(picture.blob, (f) => setUploadPct(Math.min(99, Math.round(f * 100))));
        } catch (err) {
          setUploadPct(null);
          setBusy(false);
          onUploadError(err);
          return;
        }
        setUploadPct(null);
      }
      image = uploadedUrl.current;
    }
    const outcome = await onSave({ name: { es: nameEs, en: nameEn }, sizes: draft.sizes, image });
    // After a conflict someone else saved, which may have cleaned up our unsaved picture: upload again next time.
    if (outcome === "conflict" || outcome === "photo_missing") uploadedUrl.current = null;
    if (outcome === "photo_missing") {
      if (picture) setErrors((e) => ({ ...e, picture: t.categoriesTab.form.pictureReupload }));
      else {
        setPictureGone(true);
        setErrors((e) => ({ ...e, picture: t.categoriesTab.form.pictureMissing }));
      }
    }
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
  const previewSrc = picture?.preview ?? (!pictureGone && !pictureRemoved && savedPicture ? savedPicture : null);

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

          {/* Picture for the category's tile on the main page (e.g. a collage the owner made). */}
          <div>
            <p className={field.label} id={`${uid}-picture-label`}>
              {t.categoriesTab.form.picture} <span className="font-normal text-muted">· {t.form.optional}</span>
            </p>
            <div className="flex items-start gap-4">
              <div className="relative aspect-[4/5] w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-tint sm:w-32">
                {previewSrc ? (
                  <img src={previewSrc} alt={t.categoriesTab.form.picturePreviewAlt} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-brand/60">
                    <ImagePlus className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                {(preparing || uploadPct !== null) && (
                  <div className="absolute inset-0 grid place-items-center bg-paper/75 text-brand">
                    <Spinner className="h-7 w-7" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 pt-1">
                <input
                  id={`${uid}-picture`}
                  type="file"
                  accept="image/*"
                  className="peer sr-only"
                  aria-labelledby={`${uid}-picture-label ${uid}-picture-button`}
                  aria-describedby={`${uid}-picture-hint${errors.picture ? ` ${uid}-picture-error` : ""}`}
                  aria-invalid={errors.picture ? true : undefined}
                  disabled={busy || preparing}
                  onChange={(e) => {
                    void onPickPicture(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <label
                  htmlFor={`${uid}-picture`}
                  id={`${uid}-picture-button`}
                  className={`${btn.secondary} w-full cursor-pointer whitespace-normal px-4 text-center leading-tight peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:pointer-events-none peer-disabled:opacity-55`}
                >
                  <Camera className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  {previewSrc ? t.categoriesTab.form.pictureChange : t.categoriesTab.form.picturePick}
                </label>
                <p id={`${uid}-picture-hint`} className={field.hint} aria-live="polite">
                  {preparing ? t.form.photoPreparing : `${t.categoriesTab.form.pictureHint} ${t.categoriesTab.form.pictureNoneHint}`}
                </p>
                {errors.picture && <FieldError id={`${uid}-picture-error`}>{errors.picture}</FieldError>}
                {previewSrc && !preparing && (
                  <button type="button" onClick={removePicture} className={`${btn.ghost} -ml-3 mt-1 min-h-11 px-3 text-sm text-brand-deep`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {t.categoriesTab.form.pictureRemove}
                  </button>
                )}
              </div>
            </div>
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
            <span aria-live="polite">{uploadPct !== null ? t.form.uploading(uploadPct) : busy ? t.form.saving : t.form.save}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
