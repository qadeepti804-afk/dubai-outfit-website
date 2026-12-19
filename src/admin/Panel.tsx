import { AnimatePresence } from "framer-motion";
import { ExternalLink, Info, LogOut } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { products as builtInProducts } from "../data/content";
import {
  cloneCategories,
  DEFAULT_CATEGORIES,
  LIMITS,
  makeCategoryId,
  onHomePage,
  sanitizeCatalogData,
  type CatalogData,
  type CategoryDef,
  type Product,
  type Sale,
} from "../lib/catalog";
import { saleIsLive, saleTimeLeft } from "../lib/pricing";
import { ApiError, conflictState, getCatalog, logout, saveCatalog, type CatalogState } from "./api";
import { bulkProducts, type BulkPlan } from "./bulk";
import { BulkAddSheet } from "./BulkAddSheet";
import { CategoriesTab } from "./CategoriesTab";
import { CategoryForm, type CategoryValues } from "./CategoryForm";
import { ConfirmDialog } from "./ConfirmDialog";
import { Dialog } from "./Dialog";
import { categoryNameTaken, localText, randomSuffix, sameCategory, sameProduct, sameSale } from "./helpers";
import { useAdminI18n } from "./i18n";
import { LangToggle } from "./LangToggle";
import { ProductForm, type SaveOutcome } from "./ProductForm";
import { OrdersTab } from "./OrdersTab";
import { ProductsTab } from "./ProductsTab";
import { SaleTab } from "./SaleTab";
import { panelId, SectionTabs, tabId, TAB_IDS, type TabId } from "./SectionTabs";
import { useToast } from "./Toast";
import { PanelMark, Spinner } from "./ui";

type Props = {
  /** Called on any 401: the app asks for the password again without unmounting this panel. */
  onUnauthorized: () => void;
  onLoggedOut: () => void;
  /** Changes after signing in again, so a failed first load can retry by itself. */
  authEpoch: number;
};

/** What a sheet edits: one product (null = new), one category (null = new), or a bulk paste of products. */
type SheetTarget =
  | { kind: "product"; product: Product | null }
  | { kind: "category"; category: CategoryDef | null }
  | { kind: "bulk" };
/** key: the sheet (re-mounting it animates it in again). formKey: the form inside, re-mounted with fresh data. */
type Editor = SheetTarget & { key: number; formKey: number };

/** The built-in catalogue, as the shop shows it until the first save. */
const seedProducts = (): Product[] => structuredClone(builtInProducts);
const emptyData = (): CatalogData => ({ products: [], categories: cloneCategories(DEFAULT_CATEGORIES), sale: null });

/** The history entry pushed while a sheet is open, so the phone's Back button closes the sheet. */
const isSheetEntry = () => (window.history.state as { adminSheet?: unknown } | null)?.adminSheet === true;
const pushSheetEntry = () => window.history.pushState({ adminSheet: true }, "");

type CommitOptions = {
  /** Show the change before the server confirms it (reorder); rolled back on failure. */
  optimistic?: boolean;
  /** The product form explains conflicts and missing photos itself. */
  fromForm?: boolean;
  /** The caller explains a conflict itself (category form, bulk paste, sale editor). */
  ownConflict?: boolean;
};

export function Panel({ onUnauthorized, onLoggedOut, authEpoch }: Props) {
  const { t, lang } = useAdminI18n();
  const { showToast } = useToast();
  const sheetTitleId = useId();
  const tabsId = useId();

  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [data, setData] = useState<CatalogData>(emptyData);
  const [isSeed, setIsSeed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<TabId>("products");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<CategoryDef | null>(null);
  /** Re-mounts the sale editor with the saved sale (after it changed elsewhere). */
  const [saleKey, setSaleKey] = useState(0);
  const [saleDirty, setSaleDirty] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  /** Asking before signing out would throw away an unsaved sale draft. */
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  /** Bumped when a timed sale ends, so the tab's "live" dot goes out without waiting for another change. */
  const [saleClock, setSaleClock] = useState(0);

  // Latest values for async handlers (a save may finish after other state changed).
  const dataRef = useRef<CatalogData>(data);
  const baseRef = useRef<string | null>(null);
  const formDirty = useRef(false);
  const formBusy = useRef(false);
  const editorKey = useRef(0);
  const formKey = useRef(0);
  /** Mirrors editor !== null for the history listener. */
  const editorOpen = useRef(false);
  /** Set right before our own history.back(), so its popstate is not taken for the Back button. */
  const skipPop = useRef(false);

  /** Shows what the server holds; nothing saved yet = the built-in products, the four default categories, no sale. */
  const applyState = useCallback((state: CatalogState) => {
    const next: CatalogData = {
      products: state.products ?? seedProducts(),
      categories: state.categories ?? cloneCategories(DEFAULT_CATEGORIES),
      sale: state.sale,
    };
    dataRef.current = next;
    baseRef.current = state.updatedAt;
    setData(next);
    setIsSeed(state.products === null);
  }, []);

  const setCatalog = (next: CatalogData) => {
    dataRef.current = next;
    setData(next);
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

  /**
   * Saves the whole catalogue (products, categories and sale together: the server keeps one copy and
   * refuses saves made from an outdated one). Optimistic changes (reorder) show at once and roll back on failure.
   */
  const commit = async (next: CatalogData, success: string, options: CommitOptions = {}): Promise<SaveOutcome> => {
    const { optimistic = false, fromForm = false, ownConflict = false } = options;
    if (next.products.length > LIMITS.maxProducts) {
      showToast("error", t.toast.limit(LIMITS.maxProducts));
      return "failed";
    }
    if (next.categories.length > LIMITS.maxCategories) {
      showToast("error", t.toast.categoryLimit(LIMITS.maxCategories));
      return "failed";
    }
    const checked = sanitizeCatalogData(next);
    if (!checked.ok) {
      showToast("error", t.toast.invalid);
      return "failed";
    }
    const previous = dataRef.current;
    if (optimistic) setCatalog(checked.value);
    setSaving(true);
    try {
      const saved = await saveCatalog(checked.value, baseRef.current);
      applyState(saved.products ? saved : { ...checked.value, updatedAt: saved.updatedAt });
      showToast("success", success);
      return "ok";
    } catch (err) {
      if (optimistic) setCatalog(previous);
      if (err instanceof ApiError && err.status === 409) {
        // The conflict carries the latest catalogue (products, categories and sale).
        applyState(conflictState(err));
        if (!fromForm && !ownConflict) showToast("error", t.toast.conflict);
        return "conflict";
      }
      if (fromForm && err instanceof ApiError && err.status === 400 && err.code === "missing_photo") return "photo_missing";
      reportError(err);
      return "failed";
    } finally {
      setSaving(false);
    }
  };

  /* ───────── Products ───────── */

  /**
   * Saves one product from the form. `original` is the product as the form opened it (null = new).
   * An edit is only ever applied to the product it was made from: if another phone or tab changed or
   * deleted it meanwhile, the stale draft is never written (that would undo their change, bring a
   * deleted product back, or point at a photo that was already removed).
   */
  const saveProduct = async (product: Product, isNew: boolean, original: Product | null): Promise<SaveOutcome> => {
    const current = dataRef.current;
    if (!isNew && !current.products.some((p) => p.id === product.id)) {
      closeEditorNow();
      showToast("error", t.toast.conflictDeleted);
      return "conflict";
    }
    // New products go first: the newest pieces are what visitors should see.
    const list = isNew ? [product, ...current.products] : current.products.map((p) => (p.id === product.id ? product : p));
    const outcome = await commit({ ...current, products: list }, t.toast.saved, { fromForm: true });
    if (outcome === "ok") {
      closeEditorNow();
    } else if (outcome === "conflict") {
      // dataRef now holds the server's latest catalogue.
      const latest = dataRef.current;
      const fresh = isNew ? null : latest.products.find((p) => p.id === product.id);
      if (isNew || (fresh && original && sameProduct(fresh, original, latest.categories))) {
        // Nothing this form is based on changed: saving again on top of the new list is safe.
        // (If its category was deleted meanwhile, the form now asks for another one.)
        showToast("error", t.toast.conflictSame);
      } else if (!fresh) {
        closeEditorNow();
        showToast("error", t.toast.conflictDeleted);
      } else {
        // This product itself changed elsewhere: show its latest version instead of the stale draft.
        formDirty.current = false;
        setEditor((e) => (e?.kind === "product" ? { ...e, product: fresh, formKey: ++formKey.current } : e));
        showToast("error", t.toast.conflictChanged);
      }
    }
    return outcome;
  };

  /** The list's quick switch: on / off the main page, saved at once (shown right away, undone if the save fails). */
  const toggleHome = (product: Product) => {
    if (saving) return;
    const current = dataRef.current;
    const list = current.products.map((p) => {
      if (p.id !== product.id) return p;
      const next = { ...p };
      if (onHomePage(p)) next.onHome = false;
      else delete next.onHome;
      return next;
    });
    void commit({ ...current, products: list }, t.toast.saved, { optimistic: true });
  };

  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    const list = [...dataRef.current.products];
    if (saving || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    void commit({ ...dataRef.current, products: list }, t.toast.saved, { optimistic: true });
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    const current = dataRef.current;
    const outcome = await commit(
      { ...current, products: current.products.filter((p) => p.id !== toDelete.id) },
      t.toast.deleted
    );
    if (outcome !== "failed") setToDelete(null);
  };

  /**
   * Adds the bulk paste's ready lines at the top, in pasted order, with the categories it creates, in one
   * save. The sheet stays open when some lines had problems (it keeps just those lines to fix).
   */
  const addMany = async (plan: BulkPlan): Promise<SaveOutcome> => {
    const current = dataRef.current;
    const added = bulkProducts(plan, current.categories, current.products.map((p) => p.id), randomSuffix);
    if (added.length === 0) return "failed";
    const leftover = plan.ready.length < plan.lines.length;
    const outcome = await commit(
      {
        ...current,
        products: [...added, ...current.products],
        categories: [...current.categories, ...plan.newCategories],
      },
      leftover ? t.bulk.addedLeftover(added.length) : t.bulk.added(added.length),
      { ownConflict: true }
    );
    if (outcome === "ok" && !leftover) closeEditorNow();
    // The preview re-plans against the latest catalogue by itself (new names may now match a category).
    if (outcome === "conflict") showToast("error", t.bulk.conflict);
    return outcome;
  };

  /* ───────── Categories ───────── */

  /**
   * Saves one category from its form. `original` is the category as the form opened it (null = new;
   * the id is made here from the Spanish name and never changes). Same care as products: a stale
   * draft is never written over a change made elsewhere.
   */
  const saveCategory = async (values: CategoryValues, original: CategoryDef | null): Promise<SaveOutcome> => {
    const current = dataRef.current;
    if (original && !current.categories.some((c) => c.id === original.id)) {
      closeEditorNow();
      showToast("error", t.categoriesTab.conflictDeleted);
      return "conflict";
    }
    if (!original && current.categories.length >= LIMITS.maxCategories) {
      showToast("error", t.toast.categoryLimit(LIMITS.maxCategories));
      return "failed";
    }
    const taken =
      categoryNameTaken(current.categories, values.name.es, original?.id) ||
      (values.name.en !== values.name.es && categoryNameTaken(current.categories, values.name.en, original?.id));
    if (taken) {
      showToast("error", t.categoriesTab.form.nameTaken);
      return "failed";
    }
    const { image, ...rest } = values;
    const category: CategoryDef = original
      ? { ...original, ...rest }
      : { id: makeCategoryId(values.name.es, current.categories.map((c) => c.id)), ...rest };
    if (image) category.image = image;
    else delete category.image;
    // New categories go last; the owner can move them up.
    const list = original
      ? current.categories.map((c) => (c.id === category.id ? category : c))
      : [...current.categories, category];
    // A product in a category switched to "no sizes" loses its sizes here (sanitizeCatalogData), which is intended.
    const outcome = await commit({ ...current, categories: list }, t.toast.saved, { ownConflict: true, fromForm: true });
    if (outcome === "ok") {
      closeEditorNow();
    } else if (outcome === "conflict") {
      const fresh = original ? dataRef.current.categories.find((c) => c.id === original.id) : null;
      if (!original || (fresh && sameCategory(fresh, original))) {
        showToast("error", t.categoriesTab.conflictSame);
      } else if (!fresh) {
        closeEditorNow();
        showToast("error", t.categoriesTab.conflictDeleted);
      } else {
        formDirty.current = false;
        setEditor((e) => (e?.kind === "category" ? { ...e, category: fresh, formKey: ++formKey.current } : e));
        showToast("error", t.categoriesTab.conflictChanged);
      }
    }
    return outcome;
  };

  const moveCategory = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    const list = [...dataRef.current.categories];
    if (saving || target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    void commit({ ...dataRef.current, categories: list }, t.toast.saved, { optimistic: true });
  };

  /** Deletes an empty category; checked again here because another phone may have added products to it. */
  const confirmDeleteCategory = async () => {
    const target = categoryToDelete;
    if (!target) return;
    const current = dataRef.current;
    if (!current.categories.some((c) => c.id === target.id)) {
      setCategoryToDelete(null); // already deleted elsewhere
      return;
    }
    const count = current.products.filter((p) => p.category === target.id).length;
    if (count > 0 || current.categories.length <= 1) {
      setCategoryToDelete(null);
      showToast("error", count > 0 ? t.categoriesTab.notEmpty(count) : t.categoriesTab.removeLast);
      return;
    }
    const outcome = await commit(
      { ...current, categories: current.categories.filter((c) => c.id !== target.id) },
      t.categoriesTab.deleted
    );
    if (outcome !== "failed") setCategoryToDelete(null);
  };

  /* ───────── Sale ───────── */

  /**
   * Saves the flash sale. `original` is the saved sale the editor started from: when the sale changed
   * elsewhere (loaded after a conflict), the editor is rebuilt from the latest one instead of overwriting it.
   */
  const saveSale = async (sale: Sale, original: Sale | null): Promise<SaveOutcome> => {
    if (!sameSale(dataRef.current.sale, original)) {
      setSaleKey((k) => k + 1);
      showToast("error", t.sale.conflictChanged);
      return "conflict";
    }
    const outcome = await commit({ ...dataRef.current, sale }, sale.active ? t.sale.saved : t.sale.savedOff, {
      ownConflict: true,
    });
    if (outcome === "conflict") {
      if (sameSale(dataRef.current.sale, original)) {
        showToast("error", t.sale.conflictSame);
      } else {
        setSaleKey((k) => k + 1);
        showToast("error", t.sale.conflictChanged);
      }
    }
    return outcome;
  };

  /* ───────── Sheets ───────── */

  const openSheet = (target: SheetTarget) => {
    formDirty.current = false;
    editorOpen.current = true;
    if (!isSheetEntry()) pushSheetEntry();
    setEditor({ ...target, key: ++editorKey.current, formKey: ++formKey.current });
  };
  const openEditor = (product: Product | null) => {
    if (product === null && dataRef.current.products.length >= LIMITS.maxProducts) {
      showToast("error", t.toast.limit(LIMITS.maxProducts));
      return;
    }
    openSheet({ kind: "product", product });
  };
  const openBulk = () => {
    if (dataRef.current.products.length >= LIMITS.maxProducts) {
      showToast("error", t.toast.limit(LIMITS.maxProducts));
      return;
    }
    openSheet({ kind: "bulk" });
  };
  const openCategory = (category: CategoryDef | null) => {
    if (category === null && dataRef.current.categories.length >= LIMITS.maxCategories) {
      showToast("error", t.toast.categoryLimit(LIMITS.maxCategories));
      return;
    }
    openSheet({ kind: "category", category });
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

  // Phone Back button / back gesture while a sheet is open: close the sheet (asking first when there are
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

  // Reload, tab close or leaving the page with unsaved changes in a sheet or the sale editor: let the browser ask first.
  const sheetOpen = editor !== null;
  useEffect(() => {
    if (!sheetOpen && !saleDirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!(sheetOpen && formDirty.current) && !saleDirty) return;
      event.preventDefault();
      event.returnValue = ""; // older browsers
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [sheetOpen, saleDirty]);

  // The Promoción tab's live dot is worked out at render time; re-render once when a timed sale ends.
  useEffect(() => {
    const left = saleTimeLeft(data.sale, Date.now());
    if (left === null) return;
    // setTimeout holds at most ~24.8 days; a later end simply re-arms then (saleClock is a dependency).
    const timer = window.setTimeout(() => setSaleClock((n) => n + 1), Math.min(left + 250, 2_000_000_000));
    return () => window.clearTimeout(timer);
  }, [data.sale, saleClock]);

  /** The sale editor is not a modal sheet, so its unsaved draft could be lost by signing out: ask first. */
  const requestSignOut = () => {
    if (saleDirty) setConfirmSignOut(true);
    else void signOut();
  };

  const signOut = async () => {
    setConfirmSignOut(false);
    setLoggingOut(true);
    try {
      await logout();
    } catch {
      // Even if the request fails, leave the panel; the cookie expires on its own.
    }
    onLoggedOut();
  };

  const selectTab = (next: TabId) => {
    if (next === tab) return;
    setTab(next);
    // Each section starts at its title, not halfway down the previous one's list.
    if (window.scrollY > 0) window.scrollTo({ top: 0 });
  };

  const { products, categories, sale } = data;

  /** Under each section's title: the "Saving…" line and, before the first save, the built-in catalogue note. */
  const notice = (
    <>
      <p aria-live="polite" className="mt-3 h-6 text-sm font-bold text-brand-deep">
        {saving && !editor && !toDelete && !categoryToDelete && (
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
    </>
  );

  const discardText =
    editor?.kind === "category" ? t.discard.textCategory : editor?.kind === "bulk" ? t.discard.textBulk : t.discard.text;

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
              onClick={requestSignOut}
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

      <main className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionTabs idBase={tabsId} active={tab} onChange={selectTab} saleLive={saleIsLive(sale, Date.now())} />

        {/* Every section stays mounted (hidden when not selected), so a half-written sale or a search survives a switch. */}
        {TAB_IDS.map((id) => (
          <section
            key={id}
            role="tabpanel"
            id={panelId(tabsId, id)}
            aria-labelledby={tabId(tabsId, id)}
            hidden={tab !== id}
            className="pt-5 sm:pt-8"
          >
            {id === "products" && (
              <ProductsTab
                status={status}
                onRetry={() => void load()}
                products={products}
                categories={categories}
                saving={saving}
                notice={notice}
                onAdd={() => openEditor(null)}
                onAddMany={openBulk}
                onEdit={(product) => openEditor(product)}
                onDelete={setToDelete}
                onToggleHome={toggleHome}
                onMove={move}
              />
            )}
            {id === "categories" && (
              <CategoriesTab
                status={status}
                onRetry={() => void load()}
                categories={categories}
                products={products}
                saving={saving}
                notice={notice}
                onAdd={() => openCategory(null)}
                onEdit={(category) => openCategory(category)}
                onDelete={setCategoryToDelete}
                onMove={moveCategory}
              />
            )}
            {id === "sale" && (
              <SaleTab
                status={status}
                onRetry={() => void load()}
                sale={sale}
                saving={saving}
                visible={tab === "sale"}
                notice={notice}
                onSave={saveSale}
                onDirtyChange={setSaleDirty}
                formKey={saleKey}
              />
            )}
            {id === "orders" && <OrdersTab visible={tab === "orders"} onError={reportError} />}
          </section>
        ))}
      </main>

      <AnimatePresence>
        {editor && (
          <Dialog key={editor.key} variant="sheet" onClose={requestCloseEditor} labelledBy={sheetTitleId}>
            {editor.kind === "product" && (
              <ProductForm
                key={editor.formKey}
                product={editor.product}
                categories={categories}
                titleId={sheetTitleId}
                getExistingIds={() => dataRef.current.products.map((p) => p.id)}
                onSave={(product, isNew) => saveProduct(product, isNew, editor.product)}
                onUploadError={reportError}
                onRequestClose={requestCloseEditor}
                onDirtyChange={onDirtyChange}
                onBusyChange={onBusyChange}
              />
            )}
            {editor.kind === "category" && (
              <CategoryForm
                key={editor.formKey}
                category={editor.category}
                categories={categories}
                productCount={editor.category ? products.filter((p) => p.category === editor.category?.id).length : 0}
                titleId={sheetTitleId}
                onSave={(values) => saveCategory(values, editor.category)}
                onUploadError={reportError}
                onRequestClose={requestCloseEditor}
                onDirtyChange={onDirtyChange}
                onBusyChange={onBusyChange}
              />
            )}
            {editor.kind === "bulk" && (
              <BulkAddSheet
                key={editor.formKey}
                categories={categories}
                productCount={products.length}
                titleId={sheetTitleId}
                onAdd={addMany}
                onRequestClose={requestCloseEditor}
                onDirtyChange={onDirtyChange}
                onBusyChange={onBusyChange}
              />
            )}
          </Dialog>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDiscard && (
          <ConfirmDialog
            title={t.discard.title}
            text={discardText}
            confirmLabel={t.discard.confirm}
            cancelLabel={t.discard.cancel}
            onConfirm={closeEditorNow}
            onCancel={keepEditing}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmSignOut && (
          <ConfirmDialog
            title={t.discard.title}
            text={t.discard.textSale}
            confirmLabel={t.discard.confirmSignOut}
            cancelLabel={t.discard.cancel}
            onConfirm={() => void signOut()}
            onCancel={() => {
              setConfirmSignOut(false);
              // Show the draft that was about to be lost.
              selectTab("sale");
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toDelete && (
          <ConfirmDialog
            danger
            busy={saving}
            title={t.confirmDelete.title}
            text={t.confirmDelete.text(localText(toDelete.name, lang))}
            confirmLabel={t.confirmDelete.confirm}
            cancelLabel={t.confirmDelete.cancel}
            onConfirm={() => void confirmDelete()}
            onCancel={() => setToDelete(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {categoryToDelete && (
          <ConfirmDialog
            danger
            busy={saving}
            title={t.categoriesTab.confirmDelete.title}
            text={t.categoriesTab.confirmDelete.text(localText(categoryToDelete.name, lang))}
            confirmLabel={t.categoriesTab.confirmDelete.confirm}
            cancelLabel={t.categoriesTab.confirmDelete.cancel}
            onConfirm={() => void confirmDeleteCategory()}
            onCancel={() => setCategoryToDelete(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
