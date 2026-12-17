import { Camera, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { productPhoto } from "../data/images";
import {
  findCategory,
  LIMITS,
  makeProductId,
  normalizeName,
  offeredSizes,
  onHomePage,
  SIZE_OPTIONS,
  sizeRuleFor,
  type CategoryDef,
  type Product,
  type ProductCategory,
} from "../lib/catalog";
import { uploadPhoto } from "./api";
import { BADGE_PRESETS } from "./copy";
import { localText, parsePrice, randomSuffix } from "./helpers";
import { useAdminI18n } from "./i18n";
import { PhotoError, preparePhoto } from "./image";
import { btn, chip, field, FieldError, Spinner } from "./ui";

/**
 * ok: saved (the panel closes the form). conflict: someone saved elsewhere first; the panel has decided
 * what happens to this form (kept open when this product did not change, otherwise re-opened or closed).
 * photo_missing: the server no longer has the photo. failed: nothing saved (the panel showed why).
 */
export type SaveOutcome = "ok" | "conflict" | "photo_missing" | "failed";

type Draft = {
  nameEs: string;
  nameEn: string;
  price: string;
  wholesale: string;
  category: ProductCategory;
  sizes: string[];
  colors: string[];
  /** "" = none, "0".."3" = BADGE_PRESETS index, "keep" = the product's own custom label. */
  badge: string;
  descriptionEs: string;
  descriptionEn: string;
  altEs: string;
  altEn: string;
  /** Shown in the home page's first view; new products start off (they only appear in their category). */
  onHome: boolean;
};

type FieldKey = "photo" | "nameEs" | "price" | "wholesale" | "category" | "sizes" | "colors";
type Errors = Partial<Record<FieldKey, string>>;

/** Order of the fields on screen: the first one with a problem gets the focus. */
const FIELD_ORDER: readonly FieldKey[] = ["photo", "nameEs", "price", "wholesale", "category", "sizes", "colors"];

type Phase = { kind: "idle" } | { kind: "uploading"; pct: number } | { kind: "saving" };

type Props = {
  /** null = new product. */
  product: Product | null;
  /** The catalogue's categories, in shop order (kept up to date while the form is open). */
  categories: CategoryDef[];
  titleId: string;
  /** Ids in the latest list, for new ids. Read at save time. */
  getExistingIds: () => string[];
  onSave: (product: Product, isNew: boolean) => Promise<SaveOutcome>;
  /** Upload failures (session ended, network…) are reported by the panel. */
  onUploadError: (error: unknown) => void;
  onRequestClose: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
};

/** English value worth showing in the form: hidden when it only repeats the Spanish fallback. */
const ownEnglish = (es: string, en: string) => (en && en !== es ? en : "");

function initialDraft(product: Product | null, categories: readonly CategoryDef[]): Draft {
  if (!product) {
    return {
      nameEs: "",
      nameEn: "",
      price: "",
      wholesale: "",
      category: categories[0]?.id ?? "",
      sizes: [],
      colors: [],
      badge: "",
      descriptionEs: "",
      descriptionEn: "",
      altEs: "",
      altEn: "",
      onHome: false,
    };
  }
  const presetIndex = product.badge ? BADGE_PRESETS.findIndex((b) => b.es === product.badge?.es) : -1;
  return {
    nameEs: product.name.es,
    nameEn: ownEnglish(product.name.es, product.name.en),
    price: product.price !== undefined ? String(product.price) : "",
    wholesale: product.wholesalePrice !== undefined ? String(product.wholesalePrice) : "",
    category: product.category,
    // Older data without sizes: the shop offers the default sizes, so the form starts with exactly those.
    sizes: offeredSizes(product, categories),
    colors: [...(product.colors ?? [])],
    badge: !product.badge ? "" : presetIndex >= 0 ? String(presetIndex) : "keep",
    descriptionEs: product.description.es,
    descriptionEn: ownEnglish(product.description.es, product.description.en),
    altEs: product.imageAlt.es === product.name.es ? "" : product.imageAlt.es,
    altEn: ownEnglish(product.imageAlt.es, product.imageAlt.en),
    onHome: onHomePage(product),
  };
}

export function ProductForm({
  product,
  categories,
  titleId,
  getExistingIds,
  onSave,
  onUploadError,
  onRequestClose,
  onDirtyChange,
  onBusyChange,
}: Props) {
  const { t, lang } = useAdminI18n();
  const uid = useId();
  const isNew = product === null;
  // The categories as the form opened: a later change elsewhere must not reset what the owner typed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const initial = useMemo(() => initialDraft(product, categories), [product]);

  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [photo, setPhoto] = useState<{ blob: Blob; preview: string } | null>(null);
  const [preparing, setPreparing] = useState(false);
  /** The server reported that the product's saved photo no longer exists: choose a new one or save without. */
  const [imageGone, setImageGone] = useState(false);
  /** The owner tapped "Remove photo": the product is saved without one (the shop shows "photo coming soon"). */
  const [photoRemoved, setPhotoRemoved] = useState(false);
  /** The colour being typed, before it becomes a chip. */
  const [colorInput, setColorInput] = useState("");
  const colorInputRef = useRef<HTMLInputElement>(null);
  /** URL of the new photo once uploaded, so a retried save does not upload it twice. */
  const uploadedUrl = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const busy = phase.kind !== "idle";
  const hadPhoto = Boolean(product && productPhoto(product));
  const dirty =
    photo !== null ||
    (photoRemoved && hadPhoto) ||
    colorInput.trim() !== "" ||
    JSON.stringify(draft) !== JSON.stringify(initial);
  const rule = sizeRuleFor(categories, draft.category);

  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);
  useEffect(() => onBusyChange(busy || preparing), [busy, preparing, onBusyChange]);
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  // Free the preview's memory when it is replaced or the form closes.
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.preview);
  }, [photo]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
    if (key === "nameEs" || key === "price" || key === "wholesale" || key === "sizes" || key === "colors") {
      setErrors((e) => ({ ...e, [key]: undefined }));
    }
    if (key === "category") setErrors((e) => ({ ...e, category: undefined, sizes: undefined }));
  };

  /** Why typed colours were not added. A repeat only informs; one too long or past the limit also blocks a save. */
  const colorProblem = (merged: MergedColors, withDuplicate: boolean): string | undefined =>
    merged.tooLong.length > 0
      ? t.form.colorLong(LIMITS.color)
      : merged.overLimit
        ? t.form.colorLimit(LIMITS.maxColors)
        : withDuplicate && merged.duplicate
          ? t.form.colorDuplicate
          : undefined;

  /**
   * Adds what is typed in the colour box as chips; the reason is shown when something is refused. A colour
   * that is too long stays in the box to be shortened (never cut and saved half-written); `rest` is what was
   * typed after the last comma, still being written.
   */
  const addColors = (raw: string, rest = "") => {
    const merged = mergeColors(draft.colors, raw);
    setDraft((d) => ({ ...d, colors: merged.list }));
    setColorInput([...merged.tooLong, rest].filter(Boolean).join(", "));
    setErrors((e) => ({ ...e, colors: colorProblem(merged, true) }));
    return merged;
  };

  const onColorKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter would submit the whole form; here it adds the colour instead.
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addColors(colorInput);
    }
  };

  const removeColor = (color: string) => {
    set("colors", draft.colors.filter((c) => c !== color));
    colorInputRef.current?.focus();
  };

  const onPickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setPreparing(true);
    setErrors((e) => ({ ...e, photo: undefined }));
    try {
      const prepared = await preparePhoto(file);
      uploadedUrl.current = null;
      setPhoto({ blob: prepared.blob, preview: URL.createObjectURL(prepared.blob) });
      setPhotoRemoved(false);
    } catch (err) {
      setErrors((e) => ({
        ...e,
        photo: err instanceof PhotoError && err.reason === "too_big" ? t.form.photoTooBig : t.form.photoError,
      }));
    } finally {
      setPreparing(false);
    }
  };

  const removePhoto = () => {
    setPhoto(null);
    uploadedUrl.current = null;
    setPhotoRemoved(true);
    setErrors((e) => ({ ...e, photo: undefined }));
  };

  /** The photo is optional, so only text fields, the category, the sizes and the colours can block a save. */
  const validate = (colorsError: string | undefined): Errors => {
    const next: Errors = {};
    if (!draft.nameEs.trim()) next.nameEs = t.form.nameRequired;
    const price = parsePrice(draft.price);
    if (price !== undefined && Number.isNaN(price)) next.price = t.form.priceInvalid;
    const wholesale = parsePrice(draft.wholesale);
    if (wholesale !== undefined && Number.isNaN(wholesale)) next.wholesale = t.form.wholesaleInvalid;
    // The category may have been deleted on another phone while this form was open.
    if (!findCategory(categories, draft.category)) next.category = t.form.categoryMissing;
    else if (rule === "required" && draft.sizes.length === 0) next.sizes = t.form.sizesRequired;
    if (colorsError) next.colors = colorsError;
    return next;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || preparing) return;

    // A colour still in the box (typed but not added) is saved too rather than silently lost; a repeated one is
    // simply dropped, but one too long or past the limit stops the save so the owner sees it was not added.
    const merged: MergedColors = colorInput.trim()
      ? addColors(colorInput)
      : { list: draft.colors, duplicate: false, overLimit: false, tooLong: [] };
    const colors = merged.list;
    const found = validate(colorProblem(merged, false));
    setErrors(found);
    const firstInvalid = FIELD_ORDER.find((key) => found[key]);
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${firstInvalid}`)}`)?.focus();
      return;
    }

    let image = imageGone || photoRemoved ? "" : (product?.image ?? "");
    if (photo) {
      if (!uploadedUrl.current) {
        setPhase({ kind: "uploading", pct: 0 });
        try {
          uploadedUrl.current = await uploadPhoto(photo.blob, (f) =>
            setPhase({ kind: "uploading", pct: Math.min(99, Math.round(f * 100)) })
          );
        } catch (err) {
          setPhase({ kind: "idle" });
          onUploadError(err);
          return;
        }
      }
      image = uploadedUrl.current;
    }

    const nameEs = draft.nameEs.trim();
    const nameEn = draft.nameEn.trim() || nameEs;
    const altEs = draft.altEs.trim() || nameEs;
    const descriptionEs = draft.descriptionEs.trim();
    const price = parsePrice(draft.price);
    const wholesale = parsePrice(draft.wholesale);

    const next: Product = {
      id: product?.id ?? makeProductId(nameEs, getExistingIds(), randomSuffix),
      name: { es: nameEs, en: nameEn },
      category: draft.category,
      image,
      imageAlt: { es: altEs, en: draft.altEn.trim() || (draft.altEs.trim() ? altEs : nameEn) },
      description: { es: descriptionEs, en: draft.descriptionEn.trim() || descriptionEs },
    };
    if (price !== undefined) next.price = price;
    if (wholesale !== undefined) next.wholesalePrice = wholesale;
    if (!draft.onHome) next.onHome = false;
    next.sizes = rule === "none" ? [] : SIZE_OPTIONS.filter((s) => draft.sizes.includes(s));
    if (colors.length > 0) next.colors = [...colors];
    if (draft.badge === "keep" && product?.badge) next.badge = { ...product.badge };
    else if (draft.badge !== "") next.badge = { ...BADGE_PRESETS[Number(draft.badge)] };
    // A built-in product keeps its bundled photo key and reviews unless the photo is replaced or removed.
    if (product?.imageKey && !photo && !imageGone && !photoRemoved) next.imageKey = product.imageKey;
    if (product?.rating !== undefined && product.reviews !== undefined) {
      next.rating = product.rating;
      next.reviews = product.reviews;
    }

    setPhase({ kind: "saving" });
    const outcome = await onSave(next, isNew);
    // After a conflict someone else saved, which may have cleaned up our unsaved photo: upload again next time.
    if (outcome === "conflict" || outcome === "photo_missing") uploadedUrl.current = null;
    if (outcome === "photo_missing") {
      if (photo) {
        setErrors((e) => ({ ...e, photo: t.form.photoReupload }));
      } else {
        setImageGone(true);
        setErrors((e) => ({ ...e, photo: t.form.photoMissing }));
      }
    }
    if (outcome !== "ok") setPhase({ kind: "idle" });
  };

  const previewSrc = photo?.preview ?? ((product && !imageGone && !photoRemoved && productPhoto(product)) || null);
  // Open at first only when the product already has its own English texts (never toggled by typing).
  const englishOpen = Boolean(initial.nameEn || initial.descriptionEn || initial.altEn);
  const hasErrors = FIELD_ORDER.some((key) => errors[key]);

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-7 sm:pt-6">
        <h2 id={titleId} className="flex-1 font-display text-[1.6rem] leading-tight text-ink">
          {isNew ? t.form.addTitle : t.form.editTitle}
        </h2>
        <button type="button" onClick={onRequestClose} disabled={busy} aria-label={t.close} className={btn.icon}>
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Fields */}
      <fieldset disabled={busy} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7">
        <div className="space-y-7">
          {/* Photo */}
          <div>
            <p className={field.label} id={`${uid}-photo-label`}>
              {t.form.photo} <span className="font-normal text-muted">· {t.form.optional}</span>
            </p>
            <div className="flex items-start gap-4">
              <div className="relative aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-tint sm:w-32">
                {previewSrc ? (
                  <img src={previewSrc} alt={t.form.photoPreviewAlt} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-brand/60">
                    <ImagePlus className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                {(preparing || phase.kind === "uploading") && (
                  <div className="absolute inset-0 grid place-items-center bg-paper/75 text-brand">
                    <Spinner className="h-7 w-7" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 pt-1">
                <input
                  id={`${uid}-photo`}
                  type="file"
                  accept="image/*"
                  className="peer sr-only"
                  aria-labelledby={`${uid}-photo-label ${uid}-photo-button`}
                  aria-describedby={`${uid}-photo-hint${errors.photo ? ` ${uid}-photo-error` : ""}`}
                  aria-invalid={errors.photo ? true : undefined}
                  disabled={busy || preparing}
                  onChange={(e) => {
                    void onPickPhoto(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <label
                  htmlFor={`${uid}-photo`}
                  id={`${uid}-photo-button`}
                  className={`${btn.secondary} w-full cursor-pointer whitespace-normal px-4 text-center leading-tight peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:pointer-events-none peer-disabled:opacity-55`}
                >
                  <Camera className="h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  {previewSrc ? t.form.photoChange : t.form.photoPick}
                </label>
                <p id={`${uid}-photo-hint`} className={field.hint} aria-live="polite">
                  {preparing ? t.form.photoPreparing : `${t.form.photoHint} ${t.form.photoNoneHint}`}
                </p>
                {errors.photo && <FieldError id={`${uid}-photo-error`}>{errors.photo}</FieldError>}
                {previewSrc && !preparing && (
                  <button type="button" onClick={removePhoto} className={`${btn.ghost} -ml-3 mt-1 min-h-11 px-3 text-sm text-brand-deep`}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {t.form.photoRemove}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <label htmlFor={`${uid}-nameEs`} className={field.label}>
              {t.form.nameEs} <span className="font-normal text-muted">· {t.form.required}</span>
            </label>
            <input
              id={`${uid}-nameEs`}
              type="text"
              value={draft.nameEs}
              maxLength={LIMITS.name}
              autoComplete="off"
              placeholder={t.form.namePlaceholder}
              onChange={(e) => set("nameEs", e.target.value)}
              aria-invalid={errors.nameEs ? true : undefined}
              aria-describedby={errors.nameEs ? `${uid}-nameEs-error` : undefined}
              className={field.input}
            />
            {errors.nameEs && <FieldError id={`${uid}-nameEs-error`}>{errors.nameEs}</FieldError>}
          </div>

          {/* Price */}
          <div>
            <label htmlFor={`${uid}-price`} className={field.label}>
              {t.form.price} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <div className="relative max-w-[14rem]">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted" aria-hidden="true">
                $
              </span>
              <input
                id={`${uid}-price`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={draft.price}
                maxLength={12}
                placeholder="450"
                onChange={(e) => set("price", e.target.value)}
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={`${uid}-price-hint${errors.price ? ` ${uid}-price-error` : ""}`}
                className={`${field.input} pl-8 pr-16`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted" aria-hidden="true">
                MXN
              </span>
            </div>
            <p id={`${uid}-price-hint`} className={field.hint}>
              {t.form.priceHint}
            </p>
            {errors.price && <FieldError id={`${uid}-price-error`}>{errors.price}</FieldError>}
          </div>

          {/* Wholesale price (per piece; the shop's wholesale mode shows it) */}
          <div>
            <label htmlFor={`${uid}-wholesale`} className={field.label}>
              {t.form.wholesale} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <div className="relative max-w-[14rem]">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-bold text-muted" aria-hidden="true">
                $
              </span>
              <input
                id={`${uid}-wholesale`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={draft.wholesale}
                maxLength={12}
                placeholder="380"
                onChange={(e) => set("wholesale", e.target.value)}
                aria-invalid={errors.wholesale ? true : undefined}
                aria-describedby={`${uid}-wholesale-hint${errors.wholesale ? ` ${uid}-wholesale-error` : ""}`}
                className={`${field.input} pl-8 pr-16`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-bold text-muted" aria-hidden="true">
                MXN
              </span>
            </div>
            <p id={`${uid}-wholesale-hint`} className={field.hint}>
              {t.form.wholesaleHint}
            </p>
            {errors.wholesale && <FieldError id={`${uid}-wholesale-error`}>{errors.wholesale}</FieldError>}
          </div>

          {/* Category (the owner's own list, in shop order) */}
          <ChipGroup legend={t.form.category} error={errors.category} errorId={`${uid}-category-error`}>
            {categories.map((category, index) => (
              <label key={category.id} className={chip}>
                <input
                  id={index === 0 ? `${uid}-category` : undefined}
                  type="radio"
                  name={`${uid}-category`}
                  value={category.id}
                  checked={draft.category === category.id}
                  onChange={() => set("category", category.id)}
                  aria-invalid={errors.category ? true : undefined}
                  aria-describedby={errors.category ? `${uid}-category-error` : undefined}
                  className="sr-only"
                />
                {localText(category.name, lang)}
              </label>
            ))}
          </ChipGroup>

          {/* Main page: off = only inside its category (new products start off). */}
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-white px-4 py-3.5">
            <div className="min-w-0">
              <p id={`${uid}-home-label`} className="text-[15px] font-bold text-ink">
                {t.form.homeLabel}
              </p>
              <p id={`${uid}-home-hint`} className={field.hint}>
                {t.form.homeHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.onHome}
              aria-labelledby={`${uid}-home-label`}
              aria-describedby={`${uid}-home-hint`}
              onClick={() => set("onHome", !draft.onHome)}
              className="inline-flex min-h-11 shrink-0 items-center gap-2.5 rounded-full py-1 pl-3 pr-1 text-sm font-bold text-ink transition-colors hover:bg-tint"
            >
              <span aria-hidden="true">{draft.onHome ? t.form.homeOn : t.form.homeOff}</span>
              <span
                aria-hidden="true"
                className={`relative h-8 w-14 rounded-full transition-colors duration-200 motion-reduce:transition-none ${draft.onHome ? "bg-brand" : "bg-line"}`}
              >
                <span
                  className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 motion-reduce:transition-none ${
                    draft.onHome ? "translate-x-6" : "translate-x-0"
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Sizes follow the category's rule (optional e.g. for one-size stoles, hidden for "no sizes") */}
          {rule !== "none" && (
            <ChipGroup
              legend={t.form.sizes}
              hint={rule === "optional" ? t.form.sizesOptionalHint : t.form.sizesHint}
              error={errors.sizes}
              errorId={`${uid}-sizes-error`}
            >
              {SIZE_OPTIONS.map((size, index) => (
                <label key={size} className={`${chip} min-w-14`}>
                  <input
                    id={index === 0 ? `${uid}-sizes` : undefined}
                    type="checkbox"
                    aria-invalid={errors.sizes ? true : undefined}
                    aria-describedby={errors.sizes ? `${uid}-sizes-error` : undefined}
                    value={size}
                    checked={draft.sizes.includes(size)}
                    onChange={(e) =>
                      set("sizes", e.target.checked ? [...draft.sizes, size] : draft.sizes.filter((s) => s !== size))
                    }
                    className="sr-only"
                  />
                  {size}
                </label>
              ))}
            </ChipGroup>
          )}

          {/* Colours: typed names become removable chips; the customer picks one in the shop */}
          <div>
            <label htmlFor={`${uid}-colors`} className={field.label}>
              {t.form.colors} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <p id={`${uid}-colors-hint`} className="-mt-1 mb-2.5 text-sm text-muted">
              {t.form.colorsHint(LIMITS.maxColors)}
            </p>
            {draft.colors.length > 0 && (
              <ul aria-label={t.form.colorsAdded} className="mb-2.5 flex flex-wrap gap-2">
                {draft.colors.map((color) => (
                  <li
                    key={color}
                    className="inline-flex min-h-11 items-center gap-0.5 rounded-full border border-ink bg-ink pl-4 pr-1 text-[15px] font-bold text-white"
                  >
                    {color}
                    <button
                      type="button"
                      onClick={() => removeColor(color)}
                      aria-label={t.form.colorRemove(color)}
                      className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex max-w-md gap-2">
              <input
                ref={colorInputRef}
                id={`${uid}-colors`}
                type="text"
                value={colorInput}
                // Room for a pasted list ("Rojo sangre, Marrón, Rojo chile"): with only LIMITS.color the browser would cut
                // the paste and the cut-off last colour would be saved. Each colour's own length is checked in mergeColors.
                maxLength={LIMITS.maxColors * (LIMITS.color + 2)}
                autoComplete="off"
                placeholder={t.form.colorPlaceholder}
                onKeyDown={onColorKeyDown}
                onChange={(e) => {
                  const value = e.target.value;
                  // Phone keyboards often send no key event for ",": react to the text instead.
                  const lastComma = value.lastIndexOf(",");
                  if (lastComma >= 0) {
                    addColors(value.slice(0, lastComma), value.slice(lastComma + 1).trimStart());
                  } else {
                    setColorInput(value);
                    if (errors.colors) setErrors((er) => ({ ...er, colors: undefined }));
                  }
                }}
                aria-invalid={errors.colors ? true : undefined}
                aria-describedby={`${uid}-colors-hint${errors.colors ? ` ${uid}-colors-error` : ""}`}
                className={`${field.input} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => {
                  addColors(colorInput);
                  colorInputRef.current?.focus();
                }}
                disabled={!colorInput.trim()}
                aria-label={t.form.colorAddLabel}
                className={`${btn.secondary} shrink-0 px-4`}
              >
                <Plus className="h-4 w-4 text-brand" aria-hidden="true" />
                {t.form.colorAdd}
              </button>
            </div>
            {errors.colors && <FieldError id={`${uid}-colors-error`}>{errors.colors}</FieldError>}
          </div>

          {/* Badge */}
          <ChipGroup legend={t.form.badge}>
            <label className={chip}>
              <input
                type="radio"
                name={`${uid}-badge`}
                value=""
                checked={draft.badge === ""}
                onChange={() => set("badge", "")}
                className="sr-only"
              />
              {t.form.badgeNone}
            </label>
            {BADGE_PRESETS.map((badge, index) => (
              <label key={badge.es} className={chip}>
                <input
                  type="radio"
                  name={`${uid}-badge`}
                  value={String(index)}
                  checked={draft.badge === String(index)}
                  onChange={() => set("badge", String(index))}
                  className="sr-only"
                />
                {badge[lang]}
              </label>
            ))}
            {product?.badge && initial.badge === "keep" && (
              <label className={chip}>
                <input
                  type="radio"
                  name={`${uid}-badge`}
                  value="keep"
                  checked={draft.badge === "keep"}
                  onChange={() => set("badge", "keep")}
                  className="sr-only"
                />
                {product.badge[lang]}
              </label>
            )}
          </ChipGroup>

          {/* Description */}
          <TextArea
            id={`${uid}-descriptionEs`}
            label={t.form.descriptionEs}
            suffix={t.form.optional}
            value={draft.descriptionEs}
            placeholder={t.form.descriptionPlaceholder}
            maxLength={LIMITS.description}
            rows={4}
            onChange={(v) => set("descriptionEs", v)}
          />

          {/* Photo description */}
          <div>
            <label htmlFor={`${uid}-altEs`} className={field.label}>
              {t.form.altEs} <span className="font-normal text-muted">· {t.form.optional}</span>
            </label>
            <input
              id={`${uid}-altEs`}
              type="text"
              value={draft.altEs}
              maxLength={LIMITS.alt}
              autoComplete="off"
              placeholder={draft.nameEs.trim() || undefined}
              onChange={(e) => set("altEs", e.target.value)}
              aria-describedby={`${uid}-altEs-hint`}
              className={field.input}
            />
            <p id={`${uid}-altEs-hint`} className={field.hint}>
              {t.form.altHint}
            </p>
          </div>

          {/* English */}
          <details
            open={englishOpen || undefined}
            className="group rounded-3xl border border-line bg-white/70 [&_summary::-webkit-details-marker]:hidden"
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-5 py-3 font-bold text-ink">
              <span>{t.form.english}</span>
              <span
                aria-hidden="true"
                className="grid h-8 w-8 place-items-center rounded-full bg-tint text-lg leading-none text-brand transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="space-y-5 px-5 pb-5">
              <p className="text-sm text-muted">{t.form.englishHint}</p>
              <div>
                <label htmlFor={`${uid}-nameEn`} className={field.label}>
                  {t.form.nameEn}
                </label>
                <input
                  id={`${uid}-nameEn`}
                  type="text"
                  lang="en"
                  value={draft.nameEn}
                  maxLength={LIMITS.name}
                  autoComplete="off"
                  placeholder={draft.nameEs.trim() || undefined}
                  onChange={(e) => set("nameEn", e.target.value)}
                  className={field.input}
                />
              </div>
              <TextArea
                id={`${uid}-descriptionEn`}
                label={t.form.descriptionEn}
                value={draft.descriptionEn}
                maxLength={LIMITS.description}
                rows={3}
                lang="en"
                onChange={(v) => set("descriptionEn", v)}
              />
              <div>
                <label htmlFor={`${uid}-altEn`} className={field.label}>
                  {t.form.altEn}
                </label>
                <input
                  id={`${uid}-altEn`}
                  type="text"
                  lang="en"
                  value={draft.altEn}
                  maxLength={LIMITS.alt}
                  autoComplete="off"
                  onChange={(e) => set("altEn", e.target.value)}
                  className={field.input}
                />
              </div>
            </div>
          </details>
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
          <button type="submit" disabled={busy || preparing} className={`${btn.primary} flex-[2] sm:ml-auto sm:min-w-44 sm:flex-none`}>
            {busy && <Spinner />}
            <span aria-live="polite">
              {phase.kind === "uploading"
                ? t.form.uploading(phase.pct)
                : phase.kind === "saving"
                  ? t.form.saving
                  : t.form.save}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}

type MergedColors = { list: string[]; duplicate: boolean; overLimit: boolean; tooLong: string[] };

/**
 * `list` plus the colours in `raw` (a comma also separates them, so "Rojo, Azul" adds two). Repeats (ignoring
 * case and accents) are skipped and nothing goes past LIMITS.maxColors; the flags say whether either happened.
 * Colours longer than LIMITS.color are not added (nor cut short): they come back in `tooLong`.
 */
function mergeColors(list: string[], raw: string): MergedColors {
  const next = [...list];
  let duplicate = false;
  let overLimit = false;
  const tooLong: string[] = [];
  for (const part of raw.split(",")) {
    const color = part.replace(/\s+/g, " ").trim();
    if (!color) continue;
    if (color.length > LIMITS.color) tooLong.push(color);
    else if (next.some((c) => normalizeName(c) === normalizeName(color))) duplicate = true;
    else if (next.length >= LIMITS.maxColors) overLimit = true;
    else next.push(color);
  }
  return { list: next, duplicate, overLimit, tooLong };
}

function ChipGroup(props: { legend: string; hint?: string; error?: string; errorId?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className={field.label}>{props.legend}</legend>
      {props.hint && <p className="-mt-1 mb-2.5 text-sm text-muted">{props.hint}</p>}
      <div className="flex flex-wrap gap-2">{props.children}</div>
      {props.error && props.errorId && <FieldError id={props.errorId}>{props.error}</FieldError>}
    </fieldset>
  );
}

function TextArea(props: {
  id: string;
  label: string;
  suffix?: string;
  value: string;
  placeholder?: string;
  maxLength: number;
  rows: number;
  lang?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id} className={field.label}>
        {props.label} {props.suffix && <span className="font-normal text-muted">· {props.suffix}</span>}
      </label>
      <textarea
        id={props.id}
        value={props.value}
        rows={props.rows}
        lang={props.lang}
        maxLength={props.maxLength}
        placeholder={props.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
        className={`${field.input} min-h-24 resize-y leading-relaxed`}
      />
      <p className="mt-1 text-right text-xs text-muted" aria-hidden="true">
        {props.value.length}/{props.maxLength}
      </p>
    </div>
  );
}
