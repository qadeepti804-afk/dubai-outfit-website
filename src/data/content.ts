import { productImage } from "./images";
import type { Localized } from "../i18n/types";

/* ───────────────────────── Types ───────────────────────── */

export type { Category, Product, ProductCategory } from "../lib/catalog";
import { PRODUCT_CATEGORIES, type Category, type Product } from "../lib/catalog";

export type Testimonial = {
  id: string;
  name: string;
  city: Localized;
  product: Localized;
  rating: number;
  quote: Localized;
  initials: string;
  tone: string;
};

/* ───────────────────────── Brand ───────────────────────── */

export const brand = {
  name: "Dubai Outfits",
  email: "hola@dubaioutfits.mx",
  whatsappNumber: "525512345678",
};

/** Enlace de WhatsApp con un mensaje prellenado. */
export function whatsappFor(message: string) {
  return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

/** Orden canónico de categorías; el índice enlaza con copy.products.filters. */
export const categories: Category[] = ["Todas", ...PRODUCT_CATEGORIES];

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
    id: "rosas-encaje",
    imageKey: "05-rosas-encaje",
    name: { es: "Kurti Rosas de Encaje", en: "Lace Roses Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Hecho a mano", en: "Handmade" },
    rating: 5.0,
    reviews: 94,
    image: productImage("05-rosas-encaje", photo(36043525, 720, 900)),
    imageAlt: {
      es: "Kurti blanco de algodón hecho a mano con rosas rojas y flores azules bordadas y encaje en cintura y bajo",
      en: "Handmade white cotton kurti with embroidered red roses, blue flowers, waist lace, and scalloped lace hem",
    },
    description: {
      es: "Algodón blanco bordado a mano con rosas rojas, flores azules y detalles de encaje en cintura y bajo.",
      en: "White cotton hand-embroidered with red roses, blue flowers, and lace accents at the waist and hem.",
    },
  },
  {
    id: "rayas-marino",
    imageKey: "06-rayas-marino",
    name: { es: "Kurti Rayas Marino", en: "Navy Stripes Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Hecho a mano", en: "Handmade" },
    rating: 4.9,
    reviews: 78,
    image: productImage("06-rayas-marino", photo(39287856, 720, 900)),
    imageAlt: {
      es: "Kurti de rayas azul marino y blanco con bordado artesanal blanco en medallones y flores",
      en: "Navy-and-white striped handmade kurti with white medallion and mini floral embroidery",
    },
    description: {
      es: "Rayas azul marino con medallones y florecitas bordadas a mano en hilo blanco. Ligero y muy fresco.",
      en: "Navy pinstripes with hand-embroidered white medallions and tiny flowers. Light and breathable.",
    },
  },
  {
    id: "rojo-chikankari",
    imageKey: "07-rojo-chikankari",
    name: { es: "Kurti Rojo Artesanal", en: "Artisan Red Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Hecho a mano", en: "Handmade" },
    rating: 5.0,
    reviews: 112,
    image: productImage("07-rojo-chikankari", photo(10630569, 720, 900)),
    imageAlt: {
      es: "Kurti rojo de algodón con bordado artesanal blanco en pechera geométrica y flores",
      en: "Handmade crimson red cotton kurti with white geometric yoke and botanical embroidery",
    },
    description: {
      es: "Rojo vibrante con pechera geométrica y motivos botánicos bordados a mano en hilo blanco.",
      en: "Vibrant red cotton with a geometric yoke and botanical motifs hand-embroidered in white thread.",
    },
  },
  {
    id: "cielo-rayas",
    imageKey: "08-cielo-rayas",
    name: { es: "Kurti Cielo Rayado", en: "Sky Stripe Kurti" },
    category: "kurti",
    price: 450,
    sizes: ["M", "L", "XL"],
    badge: { es: "Hecho a mano", en: "Handmade" },
    rating: 4.9,
    reviews: 65,
    image: productImage("08-cielo-rayas", photo(20407194, 720, 900)),
    imageAlt: {
      es: "Kurti azul cielo de rayas finas con bordado floral blanco hecho a mano en escote y falda",
      en: "Sky-blue fine pinstripe handmade kurti with white floral embroidery at the neckline and skirt",
    },
    description: {
      es: "Rayas finas azul cielo con bordado botánico blanco hecho a mano en cuello, mangas y bajo.",
      en: "Fine sky-blue pinstripes with white botanical hand embroidery along the neckline, sleeves, and hem.",
    },
  },
  {
    id: "sol-naciente",
    imageKey: "01-sol-naciente",
    name: { es: "Blusa Sol Naciente", en: "Sunrise Blouse" },
    category: "kurti",
    sizes: ["M", "L", "XL"],
    badge: { es: "Más vendido", en: "Best seller" },
    rating: 4.9,
    reviews: 412,
    image: productImage("01-sol-naciente", photo(36043525, 720, 900)),
    imageAlt: {
      es: "Blusa blanca con peplum, canesú de crochet y girasoles bordados",
      en: "White peplum blouse with a crochet yoke and embroidered sunflowers",
    },
    description: {
      es: "Peplum suave con canesú de crochet y girasoles bordados a mano. Fresca, liviana y fácil de combinar.",
      en: "Soft peplum with a crochet yoke and hand-embroidered sunflowers. Light, cool, and easy to style.",
    },
  },
  {
    id: "flores-de-fuego",
    imageKey: "02-flores-de-fuego",
    name: { es: "Kurti Flores de Fuego", en: "Fire Flowers Kurti" },
    category: "kurti",
    sizes: ["M", "L", "XL"],
    badge: { es: "Nuevo", en: "New" },
    rating: 4.9,
    reviews: 186,
    image: productImage("02-flores-de-fuego", photo(10630569, 720, 900)),
    imageAlt: {
      es: "Kurti blanco con rosas bordadas en rosa, rojo, morado y azul",
      en: "White kurti with roses embroidered in pink, red, purple, and blue",
    },
    description: {
      es: "Rosas bordadas a mano en el escote, mangas y bajo. La pieza que roba todas las miradas en celebraciones.",
      en: "Roses hand-embroidered at the neckline, sleeves, and hem. The piece that turns heads at any celebration.",
    },
  },
  {
    id: "denim-nomada",
    imageKey: "03-denim-nomada",
    name: { es: "Kurti Denim Nómada", en: "Nomad Denim Kurti" },
    category: "kurti",
    sizes: ["M", "L", "XL"],
    badge: { es: "Oferta", en: "Sale" },
    rating: 4.8,
    reviews: 298,
    image: productImage("03-denim-nomada", photo(39287856, 720, 900)),
    imageAlt: {
      es: "Kurti de denim azul índigo con bordado geométrico multicolor",
      en: "Indigo denim kurti with multicolored geometric embroidery",
    },
    description: {
      es: "Denim suave con bordado geométrico en el escote y el bajo. Corte limpio que va del escritorio a la calle.",
      en: "Soft denim with geometric embroidery at the neckline and hem. A clean cut that goes from desk to street.",
    },
  },
  {
    id: "encaje-naranja",
    imageKey: "04-encaje-naranja",
    name: { es: "Kurti Encaje Naranja", en: "Orange Lace Kurti" },
    category: "kurti",
    sizes: ["M", "L", "XL"],
    rating: 4.8,
    reviews: 221,
    image: productImage("04-encaje-naranja", photo(20407194, 720, 900)),
    imageAlt: {
      es: "Blusa blanca con chaleco de crochet crema y flores naranjas y verdes",
      en: "White blouse with a cream crochet vest and orange and green flowers",
    },
    description: {
      es: "Chaleco de crochet sobre blusa de algodón, con flores naranjas y verdes bordadas a mano.",
      en: "A crochet vest over a cotton blouse, with hand-embroidered orange and green flowers.",
    },
  },
];

/* ───────────────────────── Testimonials ───────────────────────── */

export const testimonials: Testimonial[] = [
  {
    id: "mariana",
    name: "Mariana G.",
    city: { es: "Ciudad de México", en: "Mexico City" },
    product: { es: "Sol Naciente", en: "Sunrise" },
    rating: 5,
    quote: {
      es: "Lo compré para la oficina y ahora es mi prenda favorita. El bordado se ve aún más bonito en persona y la tela es súper fresca.",
      en: "I bought it for the office and now it's my favorite piece. The embroidery looks even better in person and the fabric is so cool.",
    },
    initials: "MG",
    tone: "from-rose to-ember",
  },
  {
    id: "lucia",
    name: "Lucía R.",
    city: { es: "Monterrey, NL", en: "Monterrey, NL" },
    product: { es: "Flores de Fuego", en: "Fire Flowers" },
    rating: 5,
    quote: {
      es: "Fui a una boda con mi kurti Flores de Fuego y no paraban de preguntarme dónde lo compré. Llegó en tres días, empacado como regalo.",
      en: "I wore my Fire Flowers kurti to a wedding and everyone kept asking where I got it. It arrived in three days, gift-wrapped.",
    },
    initials: "LR",
    tone: "from-teal to-plum-2",
  },
  {
    id: "fernanda",
    name: "Fernanda S.",
    city: { es: "Guadalajara, JAL", en: "Guadalajara, JAL" },
    product: { es: "Denim Nómada", en: "Nomad Denim" },
    rating: 5,
    quote: {
      es: "Es cómodo para todo el día. Lo combino con jeans entre semana y con sandalias el fin de semana. Las tallas son reales.",
      en: "It's comfortable all day. I pair it with jeans on weekdays and sandals on weekends. The sizes run true.",
    },
    initials: "FS",
    tone: "from-plum-2 to-rose",
  },
  {
    id: "daniela",
    name: "Daniela P.",
    city: { es: "Puebla, PUE", en: "Puebla, PUE" },
    product: { es: "Flores de Fuego", en: "Fire Flowers" },
    rating: 5,
    quote: {
      es: "El detalle del bordado es increíble, se nota el trabajo a mano. Además el envío llegó en dos días. ¡Repetiré!",
      en: "The embroidery detail is incredible, you can tell it's handmade. Plus it arrived in two days. I'll order again!",
    },
    initials: "DP",
    tone: "from-ember to-rose",
  },
  {
    id: "ana-sofia",
    name: "Ana Sofía M.",
    city: { es: "Mérida, YUC", en: "Mérida, YUC" },
    product: { es: "Encaje Naranja", en: "Orange Lace" },
    rating: 5,
    quote: {
      es: "Compré el pack Favorito y las tres piezas me sirvieron para toda la temporada. La atención por WhatsApp fue rapidísima.",
      en: "I bought the Favorite pack and the three pieces covered me for the whole season. WhatsApp support was instant.",
    },
    initials: "AM",
    tone: "from-teal to-ember",
  },
];

/* ───────────────────────── Footer links ───────────────────────── */

/** Hrefs alineados por índice con copy.footer.shopLinks / helpLinks. */
export const footerLinkHrefs = {
  shop: ["#coleccion", "#coleccion", "#coleccion", "#lookbook", "#coleccion"],
  help: ["#faq", "#faq", "#faq", "#faq", "#faq"],
};

export const paymentMethods = ["VISA", "Mastercard", "OXXO", "SPEI", "Mercado Pago"];
