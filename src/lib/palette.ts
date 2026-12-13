/** Colour palettes the site can wear. Values live in index.css; Rosa palo is the default in @theme. */
export const palettes = [
  { id: "rosa", name: "Rosa palo", brand: "#b04f69", accent: "#b08550", hero: "#f6dfe3" },
  { id: "talavera", name: "Talavera", brand: "#23408e", accent: "#c21f3a", hero: "#23408e" },
  { id: "jacaranda", name: "Jacaranda", brand: "#6f45b8", accent: "#2f8a5a", hero: "#6f45b8" },
  { id: "agave", name: "Agave", brand: "#1d4f44", accent: "#d9584a", hero: "#1d4f44" },
  { id: "cempasuchil", name: "Cempasúchil", brand: "#3a1e4d", accent: "#e8730c", hero: "#3a1e4d" },
] as const;

export type PaletteId = (typeof palettes)[number]["id"];

export const DEFAULT_PALETTE: PaletteId = "rosa";

const STORAGE_KEY = "dubai-outfits-palette";

function isPalette(value: string | null | undefined): value is PaletteId {
  return palettes.some((palette) => palette.id === value);
}

function apply(id: PaletteId) {
  const root = document.documentElement;
  if (id === DEFAULT_PALETTE) delete root.dataset.palette;
  else root.dataset.palette = id;
  // The phone's browser bar matches the top of the page.
  const hero = palettes.find((palette) => palette.id === id)?.hero;
  if (hero) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", hero);
}

/** Pick the palette before React renders, so there is no flash: ?paleta=… first, then a saved choice. */
export function initPalette(): PaletteId {
  const fromUrl = new URLSearchParams(window.location.search).get("paleta");
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Storage can be unavailable; the default palette still works.
  }
  const id = isPalette(fromUrl) ? fromUrl : isPalette(stored) && showPalettePicker() ? stored : DEFAULT_PALETTE;
  apply(id);
  return id;
}

export function setPalette(id: PaletteId) {
  apply(id);
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage failures.
  }
}

export function currentPalette(): PaletteId {
  const id = document.documentElement.dataset.palette;
  return isPalette(id) ? id : DEFAULT_PALETTE;
}

/** The picker is a tool for choosing colours: shown while developing, or with ?paleta in the link. */
export function showPalettePicker() {
  return import.meta.env.DEV || new URLSearchParams(window.location.search).has("paleta");
}
