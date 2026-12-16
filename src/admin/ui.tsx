import { CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useAdminI18n } from "./i18n";

/** Shared class names so every button and field in the panel looks and behaves the same. */
const buttonBase =
  "inline-flex min-h-12 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full px-6 text-[15px] font-bold transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-55";

export const btn = {
  primary: `${buttonBase} bg-ink text-white shadow-sm shadow-ink/15 hover:bg-brand-deep`,
  brand: `${buttonBase} bg-brand text-white shadow-sm shadow-brand/25 hover:bg-brand-deep`,
  secondary: `${buttonBase} border border-line bg-white text-ink hover:border-brand/40 hover:bg-tint`,
  danger: `${buttonBase} bg-brand-deep text-white hover:bg-ink`,
  ghost: `${buttonBase} text-ink hover:bg-tint`,
  /** Round 44 px icon button. */
  icon: "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-white text-ink transition-[background-color,border-color,transform] duration-200 hover:border-brand/40 hover:bg-tint active:scale-[0.94] disabled:pointer-events-none disabled:opacity-35",
};

export const field = {
  label: "mb-1.5 block text-[15px] font-bold text-ink",
  hint: "mt-1.5 text-sm leading-snug text-muted",
  error: "mt-1.5 flex items-start gap-1.5 text-sm font-bold leading-snug text-brand-deep",
  input:
    "block w-full rounded-2xl border border-line bg-white px-4 py-3 text-base text-ink shadow-[inset_0_1px_2px_rgba(62,21,38,0.04)] transition-[border-color,box-shadow] placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15 aria-[invalid=true]:border-brand-deep aria-[invalid=true]:ring-brand-deep/10",
};

/** Chip for radio/checkbox groups: the real input is visually hidden but focusable. */
export const chip =
  "relative inline-flex min-h-11 cursor-pointer select-none items-center justify-center gap-1.5 rounded-full border border-line bg-white px-4 text-[15px] font-bold text-ink transition-[background-color,border-color,color] duration-200 hover:border-brand/40 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return <LoaderCircle className={`${className} animate-spin`} aria-hidden="true" />;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Small mark next to the brand name, so the panel never looks like the shop itself. */
export function PanelMark({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-tint px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-deep">
      {label}
    </span>
  );
}

/** A field's error message, linked from the field with aria-describedby. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className={field.error}>
      <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}

/** Phones: the section's main buttons stay within thumb reach at the bottom of the screen. */
export function PhoneBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-paper/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:hidden">
      <div className="flex gap-2.5">{children}</div>
    </div>
  );
}

/** While the catalogue loads (list-shaped placeholders), or when loading failed (with a retry button). */
export function LoadState({ status, onRetry }: { status: "loading" | "error"; onRetry: () => void }) {
  const { t } = useAdminI18n();
  if (status === "error") {
    return (
      <div className="rounded-3xl border border-line bg-white p-6 text-center">
        <p className="text-[15px] text-ink">{t.list.loadError}</p>
        <button type="button" onClick={onRetry} className={`${btn.secondary} mt-4`}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t.list.retry}
        </button>
      </div>
    );
  }
  return (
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
  );
}
