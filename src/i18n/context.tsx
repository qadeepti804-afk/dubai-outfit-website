import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Lang, Localized } from "./types";
import { copy, type Copy } from "./copy";

const STORAGE_KEY = "dubai-outfits-lang";

type I18nValue = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  /** Devuelve el texto del idioma activo. */
  L: (value: Localized) => string;
  /** Copia completa del idioma activo. */
  t: Copy;
  locale: string;
};

const I18nContext = createContext<I18nValue | null>(null);

function readInitialLang(): Lang {
  if (typeof window === "undefined") return "es";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "es" || stored === "en") return stored;
  } catch {
    // localStorage can be unavailable (private mode); fall through.
  }
  return "es";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures; the language still applies for this session.
    }
  }, []);

  // Keep <html lang> and the document title in sync with the active language.
  useEffect(() => {
    document.documentElement.lang = lang === "es" ? "es-MX" : "en-US";
    // A collection page sets its own title and description (CollectionPage).
    if (window.location.pathname.startsWith("/coleccion/")) return;
    document.title = lang === "es" ? copy.es.meta.title : copy.en.meta.title;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", lang === "es" ? copy.es.meta.description : copy.en.meta.description);
  }, [lang]);

  const value = useMemo<I18nValue>(() => {
    const t = copy[lang];
    return {
      lang,
      setLang,
      L: (localized) => localized[lang],
      t,
      locale: t.locale,
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within an I18nProvider");
  return ctx;
}
