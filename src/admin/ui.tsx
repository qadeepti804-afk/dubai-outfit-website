import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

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
