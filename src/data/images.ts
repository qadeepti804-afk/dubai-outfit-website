/**
 * ── Slot para las fotos de tus productos ─────────────────────────────────────
 *
 * Guarda TUS fotos en:   src/assets/products/
 * con cualquiera de estas extensiones:  .jpg  .jpeg  .png  .webp
 *
 * Usa el nombre que corresponda al producto (la clave de productImage() en
 * content.ts, p. ej. productImage("01-sol-naciente", ...)):
 *
 *     01-sol-naciente.jpg
 *     02-flores-de-fuego.jpg
 *     03-denim-nomada.jpg
 *     04-encaje-naranja.jpg
 *
 * En cuanto guardes el archivo, la foto se usa automáticamente: Vite la copia a
 * dist/assets/ al hacer el build, así que no hace falta tocar ningún otro archivo
 * ni configurar rutas.
 *
 * Mientras no exista el archivo, se usa la foto de referencia de la galería para
 * que la página nunca muestre imágenes rotas.
 */

import type { Product } from "../lib/catalog";

const localImages = import.meta.glob("../assets/**/*.{jpg,jpeg,png,webp}", {
  eager: true,
  import: "default",
}) as Record<string, string>;

/** Devuelve la foto local si existe; si no, la imagen de referencia. */
export function productImage(localKey: string, fallback: string): string {
  const match = Object.entries(localImages).find(([path]) => path.includes(`/${localKey}.`));
  return match ? match[1] : fallback;
}

/**
 * Devuelve los fotogramas para la vista 360° de un producto.
 *
 * Para activar el giro real, guarda varias tomas del mismo producto en
 * src/assets/products/ con estos nombres:
 *
 *     01-sol-naciente-01.jpg
 *     01-sol-naciente-02.jpg
 *     01-sol-naciente-03.jpg   … (idealmente 12 a 36 tomas)
 *
 * Si solo existe una foto, el visor usa un giro en 3D con el plano de la
 * imagen, así el usuario igual puede arrastrar y explorarla.
 */
export function productFrames(localKey: string, fallback: string): string[] {
  const frames = Object.entries(localImages)
    .filter(([path]) => path.includes(`/${localKey}-`) || path.includes(`/${localKey}.`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, url]) => url);

  return frames.length > 0 ? frames : [fallback];
}

/**
 * The photo to show for a product. Built-in products (with imageKey) prefer the bundled photo, so a
 * stored /assets/ URL whose hash changed after a rebuild still shows the right picture. Products
 * added in the admin page use their uploaded image.
 */
export function productPhoto(product: Pick<Product, "image" | "imageKey">): string {
  return product.imageKey ? productImage(product.imageKey, product.image) : product.image;
}

/** The frames for the quick view: bundled spin shots for built-in products, else the single photo. */
export function productPhotoFrames(product: Pick<Product, "image" | "imageKey">): string[] {
  return product.imageKey ? productFrames(product.imageKey, product.image) : [product.image];
}
