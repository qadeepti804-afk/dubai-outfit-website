import { productImage } from "./images";

/* ───────────────────────── Types ───────────────────────── */

export type { Category, Product, ProductCategory } from "../lib/catalog";
import type { Product } from "../lib/catalog";

/* ───────────────────────── Brand ───────────────────────── */

export const brand = {
  name: "Dubai Outfits",
  email: "hola@dubaioutfits.net",
  whatsappNumber: "525655523049",
};

/** Enlace de WhatsApp con un mensaje prellenado. */
export function whatsappFor(message: string) {
  return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/* ───────────────────────── Imagery (Pexels, hotlinked) ───────────────────────── */

const photo = (id: number, w: number, h: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;

// Sustituye estas referencias por tus propias fotos con:
//   hero: productImage("hero", photo(24303670, 960, 1200)),
// y guarda el archivo en src/assets/products/hero.jpg
export const images = {
  hero: productImage("hero", photo(24303670, 960, 1200)),
  embroidery: productImage("embroidery", photo(10743461, 1200, 1000)),
  craft: productImage("craft", photo(3583139, 900, 1100)),
};

/* ───────────────────────── Collection ───────────────────────── */

export const products: Product[] = [
  {
    id: "kurti-carmesi-dorado",
    imageKey: "10-kurti-carmesi-dorado",
    name: { es: "Kurti Real Carmesí y Dorado", en: "Royal Crimson & Gold Kurti" },
    category: "kurti",
    price: 680,
    wholesalePrice: 480,
    sizes: ["M", "L", "XL"],
    colors: ["Rojo sangre", "Marrón", "Rojo chile"],
    badge: { es: "Nuevo", en: "New" },
    image: productImage("10-kurti-carmesi-dorado", ""),
    imageAlt: {
      es: "Kurti rojo carmesí con bordado dorado en el pecho, en maniquí",
      en: "Crimson red kurti with gold embroidery across the yoke, on a mannequin",
    },
    description: {
      es: "Kurti con intrincado bordado geométrico y floral dorado en cuello, mangas y bastilla.",
      en: "Kurti with intricate gold geometric and floral embroidery along the neckline, sleeves, and hem.",
    },
  },
  {
    id: "tunica-marfil-encaje",
    imageKey: "11-tunica-marfil-encaje",
    name: { es: "Túnica Marfil Bordada con Encaje", en: "Ivory Embroidered Lace-Hem Tunic" },
    category: "kurti",
    price: 720,
    wholesalePrice: 510,
    sizes: ["M", "L", "XL"],
    colors: ["Blanco marfil"],
    badge: { es: "Nuevo", en: "New" },
    image: productImage("11-tunica-marfil-encaje", ""),
    imageAlt: {
      es: "Túnica blanca con rosas rojas y flores azules bordadas, en maniquí",
      en: "White tunic with embroidered red roses and blue flowers, on a mannequin",
    },
    description: {
      es: "Túnica marfil con vibrante bordado floral rojo y azul y delicado borde de encaje.",
      en: "Crisp ivory tunic with vibrant red and blue floral embroidery and delicate scalloped lace trim.",
    },
  },
  {
    id: "rosas-encaje",
    imageKey: "05-rosas-encaje",
    name: { es: "Kurti Rosas de Encaje", en: "Lace Roses Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Bordado a mano", en: "Hand embroidered" },
    image: productImage("05-rosas-encaje", photo(36043525, 720, 900)),
    imageAlt: {
      es: "Kurti blanco con rosas rojas y flores azules bordadas y encaje en cintura y bajo",
      en: "White kurti with embroidered red roses, blue flowers, waist lace, and scalloped lace hem",
    },
    description: {
      es: "Blanco, bordado con rosas rojas, flores azules y detalles de encaje en cintura y bajo.",
      en: "White, embroidered with red roses, blue flowers, and lace accents at the waist and hem.",
    },
  },
  {
    id: "rayas-marino",
    imageKey: "06-rayas-marino",
    name: { es: "Kurti Rayas Marino", en: "Navy Stripes Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Bordado a mano", en: "Hand embroidered" },
    image: productImage("06-rayas-marino", photo(39287856, 720, 900)),
    imageAlt: {
      es: "Kurti de rayas azul marino y blanco con bordado blanco en medallones y flores",
      en: "Navy-and-white striped kurti with white medallion and mini floral embroidery",
    },
    description: {
      es: "Rayas azul marino con medallones y florecitas bordadas en hilo blanco. Ligero y muy fresco.",
      en: "Navy pinstripes with embroidered white medallions and tiny flowers. Light and breathable.",
    },
  },
  {
    id: "rojo-chikankari",
    imageKey: "07-rojo-chikankari",
    name: { es: "Kurti Rojo Artesanal", en: "Artisan Red Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Bordado a mano", en: "Hand embroidered" },
    image: productImage("07-rojo-chikankari", photo(10630569, 720, 900)),
    imageAlt: {
      es: "Kurti rojo con bordado blanco en pechera geométrica y flores",
      en: "Crimson red kurti with white geometric yoke and botanical embroidery",
    },
    description: {
      es: "Rojo vibrante con pechera geométrica y motivos botánicos bordados en hilo blanco.",
      en: "Vibrant red with a geometric yoke and botanical motifs embroidered in white thread.",
    },
  },
  {
    id: "cielo-rayas",
    imageKey: "08-cielo-rayas",
    name: { es: "Kurti Cielo Rayado", en: "Sky Stripe Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Bordado a mano", en: "Hand embroidered" },
    image: productImage("08-cielo-rayas", photo(20407194, 720, 900)),
    imageAlt: {
      es: "Kurti azul cielo de rayas finas con bordado floral blanco en escote y falda",
      en: "Sky-blue fine pinstripe kurti with white floral embroidery at the neckline and skirt",
    },
    description: {
      es: "Rayas finas azul cielo con bordado botánico blanco en cuello, mangas y bajo.",
      en: "Fine sky-blue pinstripes with white botanical hand embroidery along the neckline, sleeves, and hem.",
    },
  },
  {
    id: "vestido-herencia",
    imageKey: "12-vestido-herencia",
    name: { es: "Vestido Fruncido Herencia", en: "Heritage Smocked Puff-Sleeve Dress" },
    category: "dresses",
    price: 650,
    wholesalePrice: 460,
    sizes: ["M", "L", "XL"],
    colors: ["Negro / Carmesí", "Marrón"],
    image: productImage("12-vestido-herencia", ""),
    imageAlt: {
      es: "Vestido negro con estampado dorado y franja carmesí, mangas bombachas, en maniquí",
      en: "Black dress with gold print and a crimson band, puff sleeves, on a mannequin",
    },
    description: {
      es: "Corpiño elástico fruncido con mangas bombachas de lazo y falda escalonada con motivos tradicionales dorados y carmesí.",
      en: "Stretchy smocked bodice with puff tie-sleeves and a flowing tiered skirt in traditional gold and crimson motifs.",
    },
  },
  {
    id: "vestido-botanico-solar",
    imageKey: "13-vestido-botanico-solar",
    name: { es: "Vestido Botánico Solar", en: "Sunlit Botanical Flutter Dress" },
    category: "dresses",
    price: 620,
    wholesalePrice: 440,
    sizes: ["M", "L", "XL"],
    colors: ["Beige naranja", "Crema"],
    image: productImage("13-vestido-botanico-solar", ""),
    imageAlt: {
      es: "Vestido crema con estampado floral ámbar y rosa, en maniquí",
      en: "Cream dress with an amber and rose floral print, on a mannequin",
    },
    description: {
      es: "Vestido ligero con cuello en V, mangas mariposa, cintura elástica y estampado botánico cálido en ámbar, café y rosa.",
      en: "Lightweight V-neck dress with flutter sleeves, an elastic waist, and a warm amber, espresso, and rose botanical print.",
    },
  },
  {
    id: "vestido-cobalto-rosa",
    imageKey: "14-vestido-cobalto-rosa",
    name: { es: "Vestido Botánico Cobalto y Rosa", en: "Cobalt & Rose Botanical Dress" },
    category: "dresses",
    price: 620,
    wholesalePrice: 440,
    sizes: ["M", "L", "XL"],
    colors: ["Cobalto / Rosa"],
    image: productImage("14-vestido-cobalto-rosa", ""),
    imageAlt: {
      es: "Vestido blanco con flores azul cobalto y rosa, en maniquí",
      en: "White dress with cobalt blue and pink flowers, on a mannequin",
    },
    description: {
      es: "Silueta fresca escalonada con escote en V fruncido y vibrante diseño botánico en azul cobalto y frambuesa.",
      en: "Breezy tiered silhouette with a gathered V-neckline and vibrant cobalt blue and berry botanical artwork.",
    },
  },
  {
    id: "vestido-indigo",
    imageKey: "15-vestido-indigo",
    name: { es: "Vestido Botánico Índigo Nocturno", en: "Midnight Indigo Botanical Dress" },
    category: "dresses",
    price: 620,
    wholesalePrice: 440,
    sizes: ["M", "L", "XL"],
    colors: ["Marino / Azul cielo"],
    image: productImage("15-vestido-indigo", ""),
    imageAlt: {
      es: "Vestido blanco con hojas índigo y flores azul cielo, en maniquí",
      en: "White dress with indigo leaves and sky-blue flowers, on a mannequin",
    },
    description: {
      es: "Tela suave y transpirable con mangas mariposa, follaje índigo profundo y detalles florales en azul cielo.",
      en: "Soft, breathable fabric with flutter sleeves and deep indigo foliage accented by sky-blue blossoms.",
    },
  },
  {
    id: "vestido-esmeralda",
    imageKey: "16-vestido-esmeralda",
    name: { es: "Vestido Botánico Jardín Esmeralda", en: "Emerald Garden Botanical Dress" },
    category: "dresses",
    price: 620,
    wholesalePrice: 440,
    sizes: ["M", "L", "XL"],
    colors: ["Verde bosque"],
    image: productImage("16-vestido-esmeralda", ""),
    imageAlt: {
      es: "Vestido crema con hojas verde esmeralda, en maniquí",
      en: "Cream dress with an emerald green leaf print, on a mannequin",
    },
    description: {
      es: "Estampado fresco de hojas en verde esmeralda y marino sobre base crema, ideal para tardes cálidas en la CDMX.",
      en: "Fresh leaf print in forest green and navy on an airy cream base, ideal for warm Mexico City afternoons.",
    },
  },
  {
    id: "brasier-algodon",
    imageKey: "17-brasier-algodon",
    name: { es: "Brasier de Algodón con Relleno Suave", en: "Everyday Cotton Foam Bra" },
    category: "undergarments",
    price: 240,
    wholesalePrice: 165,
    sizes: ["M", "L", "XL"],
    colors: ["Beige", "Rosa palo", "Vino"],
    image: productImage("17-brasier-algodon", ""),
    imageAlt: {
      es: "Tres brasieres en beige, rosa y vino",
      en: "Three bras in beige, blush pink, and maroon",
    },
    description: {
      es: "Brasier de copa suave y transpirable, pensado para comodidad todo el día y soporte natural. Beige, rosa y vino.",
      en: "Ultra-soft, breathable foam-cup bra designed for all-day comfort and smooth support. Beige, blush, and maroon.",
    },
  },
  {
    id: "pijama-chal-invierno",
    imageKey: "18-pijama-chal-invierno",
    name: { es: "Pijama a Rayas y Chal de Invierno", en: "Striped Night Suit & Winter Stole" },
    category: "nightwear",
    price: 540,
    wholesalePrice: 380,
    sizes: ["M", "L", "XL"],
    colors: ["Rayas rosa", "Beige crema"],
    image: productImage("18-pijama-chal-invierno", ""),
    imageAlt: {
      es: "Pijama rosa a rayas doblada junto a un chal tejido color crema",
      en: "Folded pink striped night suit beside a cream knitted stole",
    },
    description: {
      es: "Cómoda pijama de dos piezas a rayas, combinada con un suave chal tejido de invierno.",
      en: "Cozy striped two-piece night suit paired with a soft woven winter stole.",
    },
  },
];

/* ───────────────────────── Footer links ───────────────────────── */

/** Hrefs alineados por índice con copy.footer.shopLinks / helpLinks. */
export const footerLinkHrefs = {
  // Kurtis, dresses and nightwear open their collection pages (built-in category ids).
  shop: ["/coleccion/kurti", "/coleccion/dresses", "/coleccion/nightwear", "/#lookbook", "/#coleccion"],
  help: ["/#faq", "/#faq", "/#faq", "/#faq", "/#faq"],
};

/** Only bank transfer for now (confirmed 2026-12-18); add methods here when the shop accepts more. */
export const paymentMethods = ["Transferencia SPEI"];
