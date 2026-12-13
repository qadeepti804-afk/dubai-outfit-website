import { Languages } from "lucide-react";
import { useAdminI18n } from "./i18n";

export function LangToggle({ className = "" }: { className?: string }) {
  const { t, toggleLang } = useAdminI18n();
  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={t.langSwitchLabel}
      className={`inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 sm:px-3.5 text-sm font-bold text-ink transition-colors hover:border-brand/40 hover:bg-tint ${className}`}
    >
      <Languages className="hidden h-4 w-4 text-brand sm:block" aria-hidden="true" />
      <span aria-hidden="true">{t.langSwitch}</span>
    </button>
  );
}
