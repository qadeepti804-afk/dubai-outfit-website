# Fotos de tus productos — Dubai Outfits

Coloca aquí las fotos de tus productos y aparecerán solas en la página.
No hay que tocar ningún archivo de código: Vite las copia a `dist/assets/`
en el build.

## Archivos esperados

| Archivo | Producto en la página |
| --- | --- |
| `05-rosas-encaje.jpg` | Kurti Rosas de Encaje (Hecho a mano · $450 pesos · M, L, XL) |
| `06-rayas-marino.jpg` | Kurti Rayas Marino (Hecho a mano · $450 pesos · M, L, XL) |
| `07-rojo-chikankari.jpg` | Kurti Rojo Artesanal (Hecho a mano · $450 pesos · M, L, XL) |
| `08-cielo-rayas.jpg` | Kurti Cielo Rayado (Hecho a mano · $450 pesos · M, L, XL) |
| `01-sol-naciente.jpg` | Blusa Sol Naciente (blanco con girasoles bordados) |
| `02-flores-de-fuego.jpg` | Kurti Flores de Fuego (blanco con rosas rojas y moradas) |
| `03-denim-nomada.jpg` | Kurti Denim Nómada (azul con bordado geométrico) |
| `04-encaje-naranja.jpg` | Kurti Encaje Naranja (blanco con chaleco de crochet) |

Extensiones válidas: `.jpg` `.jpeg` `.png` `.webp`

## Recomendaciones

- Tamaño ideal: 1200 × 1500 px (relación 4:5, igual que las tarjetas).
- Peso recomendado: menos de 400 KB por foto.
- Fondo neutro y luz pareja, como en las fotos de referencia.
- Si el archivo no existe todavía, la página usa una foto de galería como
  respaldo, así que nunca se ven imágenes rotas.

## Fotos de marca (hero, características, beneficios)

Estas viven en `src/data/content.ts` dentro de `images`. Sustituye la URL por
una importación local del mismo modo:

```ts
import heroFoto from "../assets/hero.jpg";

export const images = {
  hero: heroFoto,
  embroidery: photo(10743461, 1200, 1000),
  craft: photo(3583139, 900, 1100),
};
```
