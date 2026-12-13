import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ExternalLink, Info, LogOut, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { products as builtInProducts } from "../data/content";
import { productPhoto } from "../data/images";
import { LIMITS, offeredSizes, sanitizeProduct, sanitizeProducts, type Product } from "../lib/catalog";
import { ease } from "../lib/motion";
import { ApiError, conflictState, getCatalog, logout, saveCatalog, type CatalogState } from "./api";
import { ConfirmDialog } from "./ConfirmDialog";
import { Dialog } from "./Dialog";
import { useAdminI18n } from "./i18n";
import { LangToggle } from "./LangToggle";
import { ProductForm, type SaveOutcome } from "./ProductForm";
import { useToast } from "./Toast";
import { btn, PanelMark, Spinner } from "./ui";

type Props = {
  /** Called on any 401: the app asks for the password again without unmounting this panel. */
  onUnauthorized: () => void;
  onLoggedOut: () => void;
  /** Changes after signing in again, so a failed first load can retry by itself. */
  authEpoch: number;
};

/** key: the sheet (re-mounting it animates it in again). formKey: the form inside, re-mounted with fresh data. */
type Editor = { product: Product | null; key: number; formKey: number };

/** The built-in list, as the shop shows it until the first save. */
const seedProducts = (): Product[] => structuredClone(builtInProducts);

/** Same content, whatever the key order (the built-in list and the server write fields in different orders). */
function sameProduct(a: Product, b: Product): boolean {
  const ca = sanitizeProduct(a);
  const cb = sanitizeProduct(b);
  return ca.ok && cb.ok && JSON.stringify(ca.value) === JSON.stringify(cb.value);
}

/** The history entry pushed while the product sheet is open, so the phone's Back button closes the sheet. */
const isSheetEntry = () => (window.history.state as { adminSheet?: unknown } | null)?.adminSheet === true;
const pushSheetEntry = () => window.history.pushState({ adminSheet: true }, "");

type CommitOptions = {
  /** Show the change before the server confirms it (reorder); rolled back on failure. */
  optimistic?: boolean;
  /** The product form explains conflicts and missing photos itself. */
  fromForm?: boolean;
};

export function Panel({ onUnauthorized, onLoggedOut, authEpoch }: Props) {
  const { t, lang } = useAdminI18n();
  const { showToast } = useToast();
  const sheetTitleId = useId();

  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [isSeed, setIsSeed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // Latest values for async handlers (a save may finish after other state changed).
  const productsRef = useRef<Product[]>([]);
  const baseRef = useRef<string | null>(null);
  const formDirty = useRef(false);
  const formBusy = useRef(false);
  const editorKey = useRef(0);
  const formKey = useRef(0);
  /** Mirrors editor !== null for the history listener. */
  const editorOpen = useRef(false);
  /** Set right before our own history.back(), so its popstate is not taken for the Back button. */
  const skipPop = useRef(false);

  const applyState = useCallback((state: CatalogState) => {
    const list = state.products ?? seedProducts();
    productsRef.current = list;
    baseRef.current = state.updatedAt;
    setProducts(list);
    setIsSeed(state.products === null);
  }, []);

  const setList = (list: Product[]) => {
    productsRef.current = list;
    setProducts(list);
  };

  /** Turns any API failure into a friendly message (or the login prompt on 401). */
  const reportError = useCallback(
    (err: unknown) => {
      const error = err instanceof ApiError ? err : null;
      if (error?.status === 401) return onUnauthorized();
      if (!error || error.status === 0) return showToast("error", t.toast.network);
      if (error.status === 413) return showToast("error", t.toast.tooBig);
      if (error.status === 415) return showToast("error", t.toast.badPhoto);
      // Never the server's raw (English) detail: the owner gets a message in the panel's language.
      if (error.status === 400) return showToast("error", error.code === "missing_photo" ? t.toast.photoMissing : t.toast.invalid);
      showToast("error", t.toast.unknown);
    },
    [onUnauthorized, showToast, t]
  );

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      applyState(await getCatalog());
      setStatus("ready");
    } catch (err) {
      setStatus("error");
      if (err instanceof ApiError && err.status === 401) onUnauthorized();
    }
  }, [applyState, onUnauthorized]);

  useEffect(() => {
    void load();
    // Only on mount; a later sign-in retries through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authEpoch > 0 && status === "error") void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authEpoch]);

  /** Saves the whole list. Optimistic changes (reorder) show at once and roll back on failure. */
  const commit = async (next: Product[], success: string, options: CommitOptions = {}): Promise<SaveOutcome> => {
    const { optimistic = false, fromForm = false } = options;
    if (next.length > LIMITS.maxProducts) {
      showToast("error", t.toast.limit(LIMITS.maxProducts));
      return "failed";
    }
    const checked = sanitizeProducts(next);
    if (!checked.ok) {
      showToast("error", t.toast.invalid);
      return "failed";
    }
    const previous = productsRef.current;
    if (optimistic) setList(checked.value);
    setSaving(true);
    try {
      const saved = await saveCatalog(checked.value, baseRef.current);
      applyState({ products: saved.products ?? checked.value, updatedAt: saved.updatedAt });
      showToast("success", success);
      return "ok";
    } catch (err) {
      if (optimistic) setList(previous);
      if (err instanceof ApiError && err.status === 409) {
        applyState(conflictState(err));
        if (!fromForm) showToast("error", t.toast.conflict);
        return "conflict";
      }
      if (fromForm && err instanceof ApiError && err.status === 400 && err.code === "missing_photo") return "photo_missing";
      reportError(err);
      return "failed";
    } finally {
      setSaving(false);
    }
  };

  /**
   * Saves one product from the form. `original` is the product as the form opened it (null = new).
   * An edit is only ever applied to the product it was made from: if another phone or tab changed or
   * deleted it meanwhile, the stale draft is never written (that would undo their change, bring a
   * deleted product back, or point at a photo that was already removed).
   */
  const saveProduct = async (product: Product, isNew: boolean, original: Product | null): Promise<SaveOutcome> => {
    const current = productsRef.current;
    if (!isNew && !current.some((p) => p.id === product.id)) {
      closeEditorNow();
      showToast("error", t.toast.conflictDeleted);
      return "conflict";
    }
    // New products go first: the newest pieces are what visitors should see.
    const next = isNew ? [product, ...current] : current.map((p) => (p.id === product.id ? product : p));
    const outcome = await commit(next, t.toast.saved, { fromForm: true });
    if (outcome === "ok") {
      closeEditorNow();
    } else if (outcome === "conflict") {
      // productsRef now holds the server's latest list.
      const fresh = isNew ? null : productsRef.current.find((p) => p.id === product.id);
      if (isNew || (fresh && original && sameProduct(fresh, original))) {
        // Nothing this form is based on changed: saving again on top of the new list is safe.
        showToast("error", t.toast.conflictSame);
      } else if (!fresh) {
        closeEditorNow();
        showToast("error", t.toast.conflictDeleted);
      } else {
        // This product itself changed elsewhere: show its latest version instead of the stale draft.
        formDirty.current = false;
        setEditor((e) => (e ? { ...e, product: fresh, formKey: ++formKey.current } : e));
        showToast("error", t.toast.conflictChanged);
      }
    }
    return outcome;
  };

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    const list = [...productsRef.current];
    if (saving || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    void commit(list, t.toast.saved, { optimistic: true });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const outcome = await commit(
      productsRef.current.filter((p) => p.id !== toDelete.id),
      t.toast.deleted
    );
    if (outcome !== "failed") setToDelete(null);
  };

  const openEditor = (product: Product | null) => {
    if (product === null && productsRef.current.length >= LIMITS.maxProducts) {
      showToast("error", t.toast.limit(LIMITS.maxProducts));
      return;
    }
    formDirty.current = false;
    editorOpen.current = true;
    if (!isSheetEntry()) pushSheetEntry();
    setEditor({ product, key: ++editorKey.current, formKey: ++formKey.current });
  };
  const closeEditorNow = () => {
    formDirty.current = false;
    editorOpen.current = false;
    setConfirmDiscard(false);
    setEditor(null);
    // Closed by a button, Escape or a save: take the sheet's history entry away again.
    if (isSheetEntry()) {
      skipPop.current = true;
      window.history.back();
    }
  };
  const keepEditing = () => {
    setConfirmDiscard(false);
    // The Back button already removed the sheet's entry; this tap (a user gesture) puts it back.
    if (editorOpen.current && !isSheetEntry()) pushSheetEntry();
  };
  const requestCloseEditor = () => {
    if (formBusy.current) return;
    if (formDirty.current) setConfirmDiscard(true);
    else closeEditorNow();
  };

  const onDirtyChange = useCallback((dirty: boolean) => {
    formDirty.current = dirty;
  }, []);
  const onBusyChange = useCallback((busy: boolean) => {
    formBusy.current = busy;
  }, []);

  // Phone Back button / back gesture while the sheet is open: close the sheet (asking first when there are
  // unsaved changes) instead of leaving the panel.
  useEffect(() => {
    // A reload keeps history.state: drop a stale sheet marker so it is not mistaken for an open sheet.
    if (isSheetEntry()) window.history.replaceState(null, "");
    const onPopState = () => {
      if (skipPop.current) {
        skipPop.current = false;
        return;
      }
      if (!editorOpen.current) return;
      if (formBusy.current) {
        pushSheetEntry(); // uploading or saving: stay
        return;
      }
      if (formDirty.current) setConfirmDiscard(true);
      else closeEditorNow();
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
    // Uses refs and state setters only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reload, tab close or leaving the page with unsaved changes in the form: let the browser ask first.
  const sheetOpen = editor !== null;
  useEffect(() => {
    if (!sheetOpen) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!formDirty.current) return;
      event.preventDefault();
      event.returnValue = ""; // older browsers
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [sheetOpen]);

  const signOut = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // Even if the request fails, leave the panel; the cookie expires on its own.
    }
    onLoggedOut();
  };

  /** Same rule as the shop: "$450" for whole pesos, "$450.50" (never "$450.5") with cents. */
  const money = (price: number) => {
    const digits = Math.round(price * 100) % 100 === 0 ? 0 : 2;
    return new Intl.NumberFormat(t.locale, {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(price);
  };

  return (
    <div className="min-h-dvh bg-paper pb-28 sm:pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center gap-2 px-4 sm:h-[4.5rem] sm:px-6">
          <p className="flex min-w-0 items-center gap-2">
            <span className="truncate font-display text-[1.3rem] leading-none text-ink sm:text-[1.55rem]">{t.brand}</span>
            <span className="hidden min-[420px]:inline-flex">
              <PanelMark label={t.panel} />
            </span>
          </p>
          <nav className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2" aria-label={t.panel}>
            <a
              href="/"
              target="_blank"
              rel="noopener"
              aria-label={t.header.viewShopLabel}
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold text-ink transition-colors hover:bg-tint sm:px-4"
            >
              <ExternalLink className="h-[18px] w-[18px] text-brand" aria-hidden="true" />
              <span className="hidden sm:inline">{t.header.viewShop}</span>
            </a>
            <LangToggle />
            <button
              type="button"
              onClick={signOut}
              disabled={loggingOut || saving}
              aria-label={t.header.logout}
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold text-ink transition-colors hover:bg-tint disabled:opacity-50 sm:px-4"
            >
              {loggingOut ? <Spinner className="h-[18px] w-[18px]" /> : <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />}
              <span className="hidden sm:inline">{t.header.logout}</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-7 sm:px-6 sm:pt-10">
        {/* Title */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[2.1rem] leading-[1.1] text-ink sm:text-[2.6rem]">{t.list.title}</h1>
            {status === "ready" && <p className="mt-2 text-[15px] font-bold text-ink">{t.list.count(products.length)}</p>}
            <p className="text-[15px] text-muted">{t.list.orderHint}</p>
          </div>
          <div className="hidden sm:block">
            <button type="button" onClick={() => openEditor(null)} disabled={status !== "ready" || saving} className={btn.brand}>
              <Plus className="h-5 w-5" aria-hidden="true" />
              {t.list.add}
            </button>
          </div>
        </div>

        <p aria-live="polite" className="mt-3 h-6 text-sm font-bold text-brand-deep">
          {saving && !editor && !toDelete && (
            <span className="inline-flex items-center gap-2">
              <Spinner className="h-4 w-4" />
              {t.list.saving}
            </span>
          )}
        </p>

        {isSeed && status === "ready" && (
          <div className="mb-5 flex gap-3 rounded-3xl border border-hero-deep/60 bg-tint px-4 py-3.5 text-[15px] leading-snug text-ink sm:px-5">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
            <p>{t.list.seedNote}</p>
          </div>
        )}

        {/* List */}
        {status === "loading" && (
          <ul className="space-y-3" aria-busy="true" aria-label={t.loading}>
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex gap-4 rounded-3xl border border-line bg-white p-3">
                <div className="aspect-[3/4] w-24 animate-pulse rounded-2xl bg-tint" />
                <div className="flex-1 space-y-3 pt-2">
                  <div className="h-5 w-2/3 animate-pulse rounded-full bg-tint" />
                  <div className="h-4 w-1/3 animate-pulse rounded-full bg-tint" />
                  <div className="h-4 w-1/2 animate-pulse rounded-full bg-tint" />
                </div>
              </li>
            ))}
          </ul>
        )}

        {status === "error" && (
          <div className="rounded-3xl border border-line bg-white p-6 text-center">
            <p className="text-[15px] text-ink">{t.list.loadError}</p>
            <button type="button" onClick={() => void load()} className={`${btn.secondary} mt-4`}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {t.list.retry}
            </button>
          </div>
        )}

        {status === "ready" && products.length === 0 && (
          <div className="rounded-3xl border border-dashed border-hero-deep bg-white/60 p-8 text-center text-[15px] text-muted">
            {t.list.empty}
          </div>
        )}

        {status === "ready" && products.length > 0 && (
          <ol className="space-y-3">
            <AnimatePresence initial={false}>
              {products.map((product, index) => {
                const name = product.name[lang] || product.name.es;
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
                        <img src={productPhoto(product)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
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
                        <p className="mt-1 text-sm leading-snug text-muted">
                          {t.categories[product.category]}
                          {offeredSizes(product).length > 0 && (
                            <>
                              <span aria-hidden="true"> · </span>
                              {offeredSizes(product).join(" · ")}
                            </>
                          )}
                        </p>
                        {product.badge && (
                          <span className="mt-2 inline-block rounded-full bg-tint px-2.5 py-0.5 text-xs font-bold text-brand-deep">
                            {product.badge[lang] || product.badge.es}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
                      <button
                        type="button"
                        onClick={() => openEditor(product)}
                        disabled={saving}
                        aria-label={t.list.editLabel(name)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-4 text-sm font-bold text-white transition-[background-color,transform] hover:bg-brand-deep active:scale-[0.97] disabled:opacity-50"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        {t.list.edit}
                      </button>
                      <button
                        type="button"
                        onClick={() => setToDelete(product)}
                        disabled={saving}
                        aria-label={t.list.removeLabel(name)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold text-brand-deep transition-[background-color,border-color,transform] hover:border-brand/40 hover:bg-tint active:scale-[0.97] disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        {t.list.remove}
                      </button>
                      <div className="ml-auto flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => move(index, -1)}
                          disabled={saving || index === 0}
                          aria-label={t.list.moveUpLabel(name)}
                          className={btn.icon}
                        >
                          <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(index, 1)}
                          disabled={saving || index === products.length - 1}
                          aria-label={t.list.moveDownLabel(name)}
                          className={btn.icon}
                        >
                          <ArrowDown className="h-[18px] w-[18px]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        )}
      </main>

      {/* Phones: the add button stays within thumb reach. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-paper/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={() => openEditor(null)}
          disabled={status !== "ready" || saving}
          className={`${btn.brand} h-[3.25rem] w-full text-base`}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          {t.list.add}
        </button>
      </div>

      <AnimatePresence>
        {editor && (
          <Dialog key={editor.key} variant="sheet" onClose={requestCloseEditor} labelledBy={sheetTitleId}>
            <ProductForm
              key={editor.formKey}
              product={editor.product}
              titleId={sheetTitleId}
              getExistingIds={() => productsRef.current.map((p) => p.id)}
              onSave={(product, isNew) => saveProduct(product, isNew, editor.product)}
              onUploadError={reportError}
              onRequestClose={requestCloseEditor}
              onDirtyChange={onDirtyChange}
              onBusyChange={onBusyChange}
            />
          </Dialog>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDiscard && (
          <ConfirmDialog
            title={t.discard.title}
            text={t.discard.text}
            confirmLabel={t.discard.confirm}
            cancelLabel={t.discard.cancel}
            onConfirm={closeEditorNow}
            onCancel={keepEditing}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toDelete && (
          <ConfirmDialog
            danger
            busy={saving}
            title={t.confirmDelete.title}
            text={t.confirmDelete.text(toDelete.name[lang] || toDelete.name.es)}
            confirmLabel={t.confirmDelete.confirm}
            cancelLabel={t.confirmDelete.cancel}
            onConfirm={() => void confirmDelete()}
            onCancel={() => setToDelete(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
