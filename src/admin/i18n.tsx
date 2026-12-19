import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { copy, type AdminCopy, type AdminLang } from "./copy";

const STORAGE_KEY = "dubai-outfits-admin-lang";

type AdminI18n = { lang: AdminLang; t: AdminCopy; toggleLang: () => void };

const Ctx = createContext<AdminI18n | null>(null);

function readStoredLang(): AdminLang {
  try {
    // English unless Spanish was picked on this device: the owners read English (2026-12-19).
    return window.localStorage.getItem(STORAGE_KEY) === "es" ? "es" : "en";
  } catch {
    return "en";
  }
}

export function AdminI18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<AdminLang>(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = copy[lang].htmlLang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
  }, [lang]);

  const toggleLang = useCallback(() => setLang((current) => (current === "es" ? "en" : "es")), []);
  const value = useMemo(() => ({ lang, t: copy[lang], toggleLang }), [lang, toggleLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdminI18n(): AdminI18n {
  const value = useContext(Ctx);
  if (!value) throw new Error("useAdminI18n must be used inside AdminI18nProvider");
  return value;
}
