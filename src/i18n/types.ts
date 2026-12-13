/** Texto localizable en los dos idiomas del sitio. */
export type Localized = {
  es: string;
  en: string;
};

export type Lang = keyof Localized;
