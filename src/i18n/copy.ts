/**
 * Textos de interfaz en los dos idiomas.
 * `es` es la referencia: `en` debe tener exactamente la misma forma.
 */
export const es = {
  locale: "es-MX",
  meta: {
    title: "Kurtis y ropa de la India en CDMX · Mayoreo y menudeo | Dubai Outfits",
    description:
      "Kurtis bordados a mano, vestidos, pijamas y ropa interior de la India. Mayoreo desde 6 piezas y menudeo. Cerca del Metro Lagunilla, Tepito, CDMX. Envíos a todo México.",
  },

  a11y: {
    skipToContent: "Saltar al contenido",
    logoHome: "Dubai Outfits, ir al inicio",
    closeNotification: "Cerrar notificación",
    closeViewer: "Cerrar visor",
    cartLabel: (count: number) => `Bolsa de compras: ${count} ${count === 1 ? "artículo" : "artículos"}`,
    cartLabelWholesale: (count: number) => `Pedido de mayoreo: ${count} ${count === 1 ? "pieza" : "piezas"}`,
    modeGroup: "Tipo de precio",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
    mobileMenu: "Menú móvil",
    mainNav: "Principal",
    collections: "Colecciones",
    prevCategories: "Ver categorías anteriores",
    nextCategories: "Ver más categorías",
    colorGroup: "Color",
    sizeGroup: "Talla",
    favorites: "Guardar en favoritos",
    unfavorites: "Quitar de favoritos",
    steps: "Pasos para hacer tu pedido",
    prevStep: "Paso anterior",
    nextStep: "Paso siguiente",
    prevProducts: "Ver productos anteriores",
    nextProducts: "Ver más productos",
  },

  announcement: {
    text: "Envío gratis en la CDMX en compras desde $1,000",
  },

  sale: {
    defaultTitle: "Venta flash",
    endsIn: "Termina en",
    offAria: (discount: number) => `${discount}% de descuento`,
    regularPrice: "Precio normal",
    msgPromo: (title: string, discount: number) => `Promoción: ${title} (-${discount}%)`,
  },

  mode: {
    retail: "Menudeo",
    wholesale: "Mayoreo",
    note: (min: number) => `Precios por pieza · mínimo ${min} piezas por modelo`,
    perPiece: "/ pieza",
    perPieceSr: "por pieza",
    askPrice: "Precio de mayoreo por WhatsApp",
    priceTbd: "Precio de mayoreo por confirmar",
    minimum: (min: number) => `Mínimo ${min} piezas por modelo: puedes combinar tallas y colores.`,
  },

  nav: {
    links: [
      { label: "Colección", href: "/#coleccion" },
      { label: "El oficio", href: "/#oficio" },
      { label: "Galería", href: "/#lookbook" },
      { label: "Cómo pedir", href: "/#como-pedir" },
      { label: "Preguntas", href: "/#faq" },
    ],
    shopNow: "Comprar ahora",
    switchTo: "Switch to English",
    switchLabel: "Cambiar idioma a inglés",
    langShort: "EN",
  },

  hero: {
    badgeNew: "Nuevo",
    badgeCollection: "Nueva colección",
    headlineLead: "Kurtis de la India en una silueta que te",
    headlineAccent: "queda perfecta.",
    body: "Kurtis con bordado a mano, vestidos y pijamas traídos de la India. Cómodos para la oficina, elegantes para la fiesta y listos para cualquier día del año.",
    ctaPrimary: "Comprar la colección",
    ctaSecondary: "Ver la galería",
    assurances: ["Pago por transferencia", "Envío gratis desde $1,000", "Cambios en 7 días"],
    photoAlt: "Modelo luciendo un kurti blanco con bordado floral tradicional",
  },

  social: {
    marquee: [
      "Kurtis de la India",
      "Mayoreo y menudeo",
      "Envío a todo México",
      "Envío en 48 h",
      "Cambios en 7 días",
      "Pide por WhatsApp",
    ],
  },

  features: {
    eyebrow: "Por qué nos eligen",
    titleLead: "Diseñado para la mujer que ",
    titleAccent: "hace todo.",
    description:
      "Cada pieza combina bordados llenos de color con cortes pensados para tu día real: trabajo, familia, amigas y celebraciones.",
    heroHours: "Detalle del bordado en el canesú",
    heroTitleLead: "Bordado a mano, ",
    heroTitleAccent: "pieza por pieza",
    heroBody:
      "Flores, grecas y colores vivos en cada kurti. Elegimos cada modelo por su bordado y su caída.",
    heroAlt: "Detalle del bordado blanco en el canesú del kurti rojo",
    items: [
      {
        title: "Cómodo todo el día",
        text: "Telas ligeras con caída fluida para moverte con libertad, del calor del verano a la oficina.",
      },
      {
        title: "Un corte que te favorece",
        text: "Siluetas rectas y amplias que estilizan sin apretar. Varias tallas; si tienes duda, te ayudamos por WhatsApp.",
      },
      {
        title: "Del trabajo a la fiesta",
        text: "Combínalo con jeans, pantalón de lino o falda midi. Un kurti, mil looks.",
      },
      {
        title: "Fácil de cuidar",
        text: "Lávalo a mano o en ciclo delicado con agua fría, del revés, para cuidar el bordado.",
      },
      {
        title: "Envío a todo México",
        text: "Despachamos en 48 h. Envío gratis desde $1,000 en la CDMX y entrega en 2 a 5 días hábiles.",
        cta: "Ver la colección",
        ctaHref: "/#coleccion",
      },
    ],
  },

  products: {
    eyebrow: "Colección 2026",
    titleLead: "Piezas que todas ",
    titleAccent: "quieren llevar.",
    description: "Bordado a mano, siluetas cómodas y colores pensados para cada ocasión.",
    all: "Destacados",
    pieces: (n: number) => (n === 1 ? "1 pieza" : `${n} piezas`),
    colors: (n: number) => (n === 1 ? "1 color" : `${n} colores`),
    photoSoon: "Foto pronto",
    currency: "pesos",
    quickView: "Vista rápida",
    quickViewAria: (name: string) => `Vista rápida de ${name}`,
    adding: "Agregando…",
    added: "¡Agregado!",
    emptyTitle: "¿No encuentras tu talla o color?",
    emptyBody: "Escríbenos por WhatsApp y te avisamos cuando regrese a stock.",
    emptyCta: "Escribir por WhatsApp",
    regionLabel: "Colección de productos",
  },

  viewer: {
    dragSpin: "Arrastra para girar 360°",
    dragExplore: "Arrastra para explorar",
    pause: "Pausar giro",
    resume: "Girar solo",
    reset: "Reiniciar",
    frameOf: (index: number, total: number) => `${index} / ${total}`,
    size: "Talla",
    color: "Color",
    quantity: "Cantidad",
    decrease: "Una pieza menos",
    increase: "Una pieza más",
    addToBag: "Agregar a la bolsa",
    addPieces: (n: number) => (n === 1 ? "Agregar 1 pieza al pedido" : `Agregar ${n} piezas al pedido`),
    adding: "Agregando…",
    added: "¡Agregado!",
    shipping: "Envío gratis en la CDMX desde $1,000. Cambios en 7 días.",
    buyNowMin: (min: number) => `Para pedir directo por WhatsApp elige al menos ${min} piezas, o agrégalas al pedido y combina tallas y colores.`,
    /** `details` is bag.lineDetails(size, color); may be empty. */
    addedToast: (name: string, details: string, qty: number, wholesale: boolean) => {
      const piece = details ? `${name} (${details})` : name;
      const where = wholesale ? "tu pedido de mayoreo" : "tu bolsa";
      return qty > 1 ? `${qty} × ${piece} se agregaron a ${where}` : `${piece} se agregó a ${where}`;
    },
  },

  benefits: {
    cta: "Descubrir la colección",
  },

  collection: {
    home: "Inicio",
    breadcrumb: "Estás aquí",
    back: "Volver a la tienda",
    others: "Otras colecciones",
    notFoundTitle: "No encontramos esta colección",
    notFoundBody: "Puede que ya no esté disponible. Mira nuestras otras colecciones.",
    metaTitle: (name: string) => `${name} · Mayoreo y menudeo | Dubai Outfits`,
    metaDescription: (name: string) =>
      `${name} de Dubai Outfits: kurtis y ropa de la India en CDMX. Mayoreo desde 6 piezas y menudeo. Pide por WhatsApp, envíos a todo México.`,
  },

  howTo: {
    titleLead: "Pedir es ",
    titleAccent: "muy fácil.",
    description: "Cuatro pasos, todo por WhatsApp.",
    step: (n: number) => `Paso ${n}`,
    steps: [
      {
        title: "Elige tus piezas",
        text: "Agrega a tu bolsa los modelos, tallas y colores que quieras. Para mayoreo, mínimo 6 piezas por modelo.",
      },
      {
        title: "Envía tu pedido por WhatsApp",
        text: "Toca «Enviar pedido»: el mensaje llega con todo escrito y te confirmamos disponibilidad.",
      },
      {
        title: "Paga por transferencia",
        text: "Te enviamos los datos para pagar por transferencia bancaria (SPEI).",
      },
      {
        title: "Recibe en casa",
        text: "Enviamos a todo México. Envío gratis en la CDMX en compras desde $1,000.",
      },
    ],
  },

  faq: {
    eyebrow: "Preguntas frecuentes",
    titleLead: "Resolvemos tus ",
    titleAccent: "dudas.",
    description: "Todo lo que necesitas saber antes de tu primera compra.",
    stillTitle: "¿Aún tienes preguntas?",
    stillBody: "Escríbenos por WhatsApp y te respondemos lo antes posible.",
    stillCta: "Escribir por WhatsApp",
    items: [
      {
        q: "¿Cuánto tarda mi pedido?",
        a: "Despachamos en 48 horas hábiles. La entrega toma de 2 a 5 días hábiles a cualquier parte de México. Recibirás tu número de guía por correo y WhatsApp.",
      },
      {
        q: "¿Cómo elijo mi talla?",
        a: "Escríbenos por WhatsApp con tus medidas de busto, cintura y cadera y te decimos qué talla te queda. Si estás entre dos tallas, elige la mayor para un corte más holgado y cómodo.",
      },
      {
        q: "¿Puedo cambiar o devolver mi compra?",
        a: "Sí. Tienes 7 días desde la entrega para cambios o devoluciones, siempre que la prenda esté sin uso y con sus etiquetas originales.",
      },
      {
        q: "¿Qué formas de pago aceptan?",
        a: "Por transferencia bancaria (SPEI). Al confirmar tu pedido por WhatsApp te enviamos los datos para pagar. El envío es gratis en compras desde $1,000 en la Ciudad de México.",
      },
      {
        q: "¿Cómo cuido mi kurti bordado?",
        a: "Lávalo a mano o en ciclo delicado con agua fría y del revés. No uses cloro, sécalo a la sombra y plánchalo por el revés con vapor suave.",
      },
      {
        q: "¿Venden al mayoreo?",
        a: "Sí. Con 6 piezas o más por modelo obtienes precio de mayoreo, y puedes combinar tallas y colores. Elige «Mayoreo» en la colección para ver esos precios.",
      },
    ],
  },

  lookbook: {
    eyebrow: "Así se luce",
    titleLead: "Hecho para lucir. ",
    titleAccent: "Visto en la calle.",
    description:
      "Ideas para lucir un kurti en la ciudad: bordado que se mueve contigo, de la mañana a la noche.",
    cta: "Ver la colección",
    pause: "Pausar",
    resume: "Reproducir",
    prev: "Foto anterior",
    next: "Foto siguiente",
    goTo: (index: number) => `Ir a la foto ${index}`,
    counter: (index: number, total: number) => `${index} de ${total}`,
    regionLabel: "Galería de looks con kurtis",
    slides: [
      {
        title: "Centro histórico",
        text: "Paseando con un kurti bordado.",
        alt: "Modelo caminando por una calle colonial con un kurti blanco bordado de colores",
      },
      {
        title: "Azotea al atardecer",
        text: "Una tela que se mueve contigo.",
        alt: "Modelo girando en una azotea con un kurti blanco bordado con flores vivas",
      },
      {
        title: "Sesión de estudio",
        text: "Denim bordado, corte limpio.",
        alt: "Modelo de pie en estudio con un kurti de denim índigo bordado en tonos vivos",
      },
      {
        title: "Callejón de colores",
        text: "Rosas bordadas de colores.",
        alt: "Modelo cruzando una calle empedrada con un kurti blanco bordado con rosas de colores",
      },
      {
        title: "Hora dorada",
        text: "Crochet y flores al sol.",
        alt: "Retrato a contraluz de una modelo con blusa blanca y chaleco de crochet bordado",
      },
    ],
  },

  footer: {
    tagline: "Kurtis y ropa de la India en la Ciudad de México, para mujeres que aman los detalles y la comodidad.",
    shopHeading: "Tienda",
    helpHeading: "Ayuda",
    contactHeading: "Contacto",
    shopLinks: [
      "Kurtis de la India",
      "Vestidos florales",
      "Pijamas e invierno",
      "Galería de looks",
      "Precios de mayoreo",
    ],
    helpLinks: [
      "Cómo elegir tu talla",
      "Envíos a todo México",
      "Cambios y devoluciones",
      "Cuidado del bordado",
      "Preguntas frecuentes",
    ],
    location: "Cerca del Metro Lagunilla, Tepito, Col. Morelos, 06200 Ciudad de México, CDMX. Enviamos a todo el país.",
    whatsapp: "WhatsApp: +52 56 5552 3049",
    copyright: "© 2026 Dubai Outfits. Ciudad de México.",
    backToTop: "Volver arriba",
    paymentsLabel: "Métodos de pago",
    navShop: "Tienda",
    navHelp: "Ayuda",
    navContact: "Contacto",
  },

  bag: {
    title: "Tu bolsa",
    titleWholesale: "Tu pedido de mayoreo",
    close: "Cerrar bolsa",
    closeWholesale: "Cerrar pedido de mayoreo",
    empty: "Tu bolsa está vacía.",
    emptyWholesale: "Tu pedido de mayoreo está vacío.",
    emptyHint: "Elige una pieza y tu talla; aquí aparece lista para pedir por WhatsApp.",
    emptyHintWholesale: (min: number) => `Elige modelos, tallas y colores; mínimo ${min} piezas por modelo para precio de mayoreo.`,
    emptyCta: "Ver la colección",
    size: "Talla",
    color: "Color",
    /** "talla M, color Maroon", for the order message and the confirmation; "" when neither. */
    lineDetails: (size: string, color: string) =>
      [size && `talla ${size}`, color && `color ${color}`].filter(Boolean).join(", "),
    /** The order's number in the WhatsApp message (the same code the shop sees in its order list). */
    msgOrderCode: (code: string) => `Pedido #${code}`,
    missing: (n: number) =>
      n === 1 ? "Falta 1 pieza de este modelo para precio de mayoreo" : `Faltan ${n} piezas de este modelo para precio de mayoreo`,
    orderBlocked: (min: number) => `Para pedir al mayoreo, cada modelo necesita al menos ${min} piezas (puedes combinar tallas y colores).`,
    remove: "Quitar",
    decrease: (name: string) => `Quitar una pieza de ${name}`,
    increase: (name: string) => `Agregar una pieza de ${name}`,
    total: "Total",
    priceTbd: "Precio por confirmar",
    totalTbd: "más piezas con precio por confirmar",
    note: "Te confirmamos disponibilidad, envío y forma de pago por WhatsApp. Envío gratis en la CDMX desde $1,000.",
    noteWholesale: "Precios de mayoreo por pieza. Te confirmamos disponibilidad, envío y forma de pago por WhatsApp.",
    order: "Pedir por WhatsApp",
    modeRetail: "Precios de menudeo",
    modeWholesale: (min: number) => `Precios de mayoreo · mínimo ${min} por modelo`,
    subtotal: "Subtotal",
    copy: "Copiar pedido",
    copied: "¡Copiado!",
    copiedSr: "Pedido copiado. Pégalo en WhatsApp o donde quieras.",
    copyFailed: "No se pudo copiar",
    send: "Enviar pedido",
    clear: "Vaciar bolsa",
    clearWholesale: "Vaciar pedido",
    view: "Ver bolsa",
    viewWholesale: "Ver pedido",
    buyNow: "Comprar ahora por WhatsApp",
    msgGreeting: "Hola, quiero hacer este pedido en Dubai Outfits:",
    msgGreetingWholesale: "Hola, quiero hacer este pedido de mayoreo en Dubai Outfits:",
    msgClosing: "¿Me confirman disponibilidad y envío? Gracias.",
  },

  whatsappFab: {
    label: "Escríbenos por WhatsApp",
    message: "Hola, quiero información sobre sus kurtis bordados",
  },
};

export type Copy = typeof es;

export const en: Copy = {
  locale: "en-US",
  meta: {
    title: "Indian kurtis and clothing in Mexico City · Wholesale and retail | Dubai Outfits",
    description:
      "Hand-embroidered kurtis, dresses, nightwear and undergarments from India. Wholesale from 6 pieces and retail. Near Lagunilla Metro, Tepito, Mexico City. Shipping across Mexico.",
  },

  a11y: {
    skipToContent: "Skip to content",
    logoHome: "Dubai Outfits, go to the homepage",
    closeNotification: "Close notification",
    closeViewer: "Close viewer",
    cartLabel: (count: number) => `Shopping bag: ${count} ${count === 1 ? "item" : "items"}`,
    cartLabelWholesale: (count: number) => `Wholesale order: ${count} ${count === 1 ? "piece" : "pieces"}`,
    modeGroup: "Price type",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    mobileMenu: "Mobile menu",
    mainNav: "Main",
    collections: "Collections",
    prevCategories: "Previous categories",
    nextCategories: "More categories",
    colorGroup: "Color",
    sizeGroup: "Size",
    favorites: "Save to favorites",
    unfavorites: "Remove from favorites",
    steps: "Steps to place your order",
    prevStep: "Previous step",
    nextStep: "Next step",
    prevProducts: "Previous products",
    nextProducts: "More products",
  },

  announcement: {
    text: "Free shipping in Mexico City on orders over $1,000",
  },

  sale: {
    defaultTitle: "Flash sale",
    endsIn: "Ends in",
    offAria: (discount: number) => `${discount}% off`,
    regularPrice: "Regular price",
    msgPromo: (title: string, discount: number) => `Promotion: ${title} (-${discount}%)`,
  },

  mode: {
    retail: "Retail",
    wholesale: "Wholesale",
    note: (min: number) => `Prices per piece · minimum ${min} pieces per style`,
    perPiece: "/ piece",
    perPieceSr: "per piece",
    askPrice: "Wholesale price on WhatsApp",
    priceTbd: "Wholesale price to be confirmed",
    minimum: (min: number) => `Minimum ${min} pieces per style: you can mix sizes and colors.`,
  },

  nav: {
    links: [
      { label: "Collection", href: "/#coleccion" },
      { label: "The craft", href: "/#oficio" },
      { label: "Lookbook", href: "/#lookbook" },
      { label: "How to order", href: "/#como-pedir" },
      { label: "FAQ", href: "/#faq" },
    ],
    shopNow: "Shop now",
    switchTo: "Cambiar a español",
    switchLabel: "Switch language to Spanish",
    langShort: "ES",
  },

  hero: {
    badgeNew: "New",
    badgeCollection: "New collection",
    headlineLead: "Indian kurtis in a silhouette that",
    headlineAccent: " fits you perfectly.",
    body: "Kurtis with hand embroidery, dresses and nightwear from India. Comfortable for the office, elegant for a night out, and ready for any day of the year.",
    ctaPrimary: "Shop the collection",
    ctaSecondary: "View the lookbook",
    assurances: ["Pay by bank transfer", "Free shipping over $1,000", "7-day returns"],
    photoAlt: "Model wearing a white kurti with traditional floral embroidery",
  },

  social: {
    marquee: [
      "Kurtis from India",
      "Wholesale and retail",
      "Shipping across Mexico",
      "Ships in 48 h",
      "7-day returns",
      "Order on WhatsApp",
    ],
  },

  features: {
    eyebrow: "Why they choose us",
    titleLead: "Designed for the woman who ",
    titleAccent: "does it all.",
    description:
      "Every piece pairs colorful embroidery with cuts designed for your real day: work, family, friends, and celebrations.",
    heroHours: "Embroidery detail on the yoke",
    heroTitleLead: "Hand embroidered, ",
    heroTitleAccent: "piece by piece",
    heroBody:
      "Flowers, patterns and vivid colors on every kurti. We choose each style for its embroidery and drape.",
    heroAlt: "Close-up of the white embroidery on the red kurti's yoke",
    items: [
      {
        title: "Comfortable all day",
        text: "Light fabrics with a fluid drape that moves with you, from summer heat to the office.",
      },
      {
        title: "A cut that flatters you",
        text: "Straight, relaxed silhouettes that streamline without squeezing. Several sizes; if in doubt, we help you on WhatsApp.",
      },
      {
        title: "From work to party",
        text: "Style it with jeans, linen trousers, or a midi skirt. One kurti, a thousand looks.",
      },
      {
        title: "Easy to care for",
        text: "Wash by hand or on a delicate cycle in cold water, inside out, to protect the embroidery.",
      },
      {
        title: "Shipping across Mexico",
        text: "We dispatch in 48 h. Free shipping over $1,000 in Mexico City, with delivery in 2 to 5 business days.",
        cta: "See the collection",
        ctaHref: "/#coleccion",
      },
    ],
  },

  products: {
    eyebrow: "Collection 2026",
    titleLead: "Pieces everyone ",
    titleAccent: "wants to wear.",
    description: "Hand embroidery, comfortable silhouettes, and colors chosen for every occasion.",
    all: "Featured",
    pieces: (n: number) => (n === 1 ? "1 piece" : `${n} pieces`),
    colors: (n: number) => (n === 1 ? "1 color" : `${n} colors`),
    photoSoon: "Photo coming soon",
    currency: "pesos",
    quickView: "Quick view",
    quickViewAria: (name: string) => `Quick view of ${name}`,
    adding: "Adding…",
    added: "Added!",
    emptyTitle: "Can't find your size or color?",
    emptyBody: "Message us on WhatsApp and we'll let you know when it's back in stock.",
    emptyCta: "Chat on WhatsApp",
    regionLabel: "Product collection",
  },

  viewer: {
    dragSpin: "Drag to spin 360°",
    dragExplore: "Drag to explore",
    pause: "Pause spin",
    resume: "Auto-spin",
    reset: "Reset",
    frameOf: (index: number, total: number) => `${index} / ${total}`,
    size: "Size",
    color: "Color",
    quantity: "Quantity",
    decrease: "One piece less",
    increase: "One piece more",
    addToBag: "Add to bag",
    addPieces: (n: number) => (n === 1 ? "Add 1 piece to the order" : `Add ${n} pieces to the order`),
    adding: "Adding…",
    added: "Added!",
    shipping: "Free shipping in Mexico City over $1,000. 7-day returns.",
    buyNowMin: (min: number) => `To order straight on WhatsApp pick at least ${min} pieces, or add them to the order and mix sizes and colors.`,
    /** `details` is bag.lineDetails(size, color); may be empty. */
    addedToast: (name: string, details: string, qty: number, wholesale: boolean) => {
      const piece = details ? `${name} (${details})` : name;
      const where = wholesale ? "your wholesale order" : "your bag";
      return qty > 1 ? `${qty} × ${piece} added to ${where}` : `${piece} added to ${where}`;
    },
  },

  benefits: {
    cta: "Explore the collection",
  },

  collection: {
    home: "Home",
    breadcrumb: "You are here",
    back: "Back to the shop",
    others: "Other collections",
    notFoundTitle: "We couldn't find this collection",
    notFoundBody: "It may no longer be available. Take a look at our other collections.",
    metaTitle: (name: string) => `${name} · Wholesale and retail | Dubai Outfits`,
    metaDescription: (name: string) =>
      `${name} from Dubai Outfits: Indian kurtis and clothing in Mexico City. Wholesale from 6 pieces and retail. Order on WhatsApp, shipping across Mexico.`,
  },

  howTo: {
    titleLead: "Ordering is ",
    titleAccent: "easy.",
    description: "Four steps, all on WhatsApp.",
    step: (n: number) => `Step ${n}`,
    steps: [
      {
        title: "Pick your pieces",
        text: "Add the styles, sizes and colors you want to your bag. For wholesale, at least 6 pieces per style.",
      },
      {
        title: "Send your order on WhatsApp",
        text: "Tap “Send order”: the message arrives fully typed out and we confirm availability.",
      },
      {
        title: "Pay by bank transfer",
        text: "We send you the details to pay by bank transfer (SPEI).",
      },
      {
        title: "Get it at home",
        text: "We ship across Mexico. Free shipping in Mexico City on orders over $1,000.",
      },
    ],
  },

  faq: {
    eyebrow: "Frequently asked questions",
    titleLead: "We answer your ",
    titleAccent: "questions.",
    description: "Everything you need to know before your first purchase.",
    stillTitle: "Still have questions?",
    stillBody: "Message us on WhatsApp and we'll reply as soon as we can.",
    stillCta: "Chat on WhatsApp",
    items: [
      {
        q: "How long does my order take?",
        a: "We dispatch within 48 business hours. Delivery takes 2 to 5 business days anywhere in Mexico. You'll get your tracking number by email and WhatsApp.",
      },
      {
        q: "How do I choose my size?",
        a: "Send us your bust, waist, and hip measurements on WhatsApp and we'll tell you which size fits. If you're between sizes, size up for a looser, more comfortable fit.",
      },
      {
        q: "Can I exchange or return my purchase?",
        a: "Yes. You have 7 days from delivery to exchange or return, as long as the garment is unworn and has its original tags.",
      },
      {
        q: "What payment methods do you accept?",
        a: "Bank transfer (SPEI). When we confirm your order on WhatsApp, we send you the payment details. Shipping is free on orders over $1,000 in Mexico City.",
      },
      {
        q: "How do I care for my embroidered kurti?",
        a: "Wash by hand or on a delicate cycle in cold water, inside out. No bleach, dry in the shade, and iron on the reverse with light steam.",
      },
      {
        q: "Do you sell wholesale?",
        a: "Yes. With 6 or more pieces per style you get the wholesale price, and you can mix sizes and colors. Choose “Wholesale” in the collection to see those prices.",
      },
    ],
  },

  lookbook: {
    eyebrow: "How it looks",
    titleLead: "Made to be worn. ",
    titleAccent: "Seen on the street.",
    description: "Ideas for wearing a kurti around the city: embroidery that moves with you, from morning to night.",
    cta: "Shop the collection",
    pause: "Pause",
    resume: "Play",
    prev: "Previous photo",
    next: "Next photo",
    goTo: (index: number) => `Go to photo ${index}`,
    counter: (index: number, total: number) => `${index} of ${total}`,
    regionLabel: "Gallery of kurti looks",
    slides: [
      {
        title: "Historic downtown",
        text: "Walking in an embroidered kurti.",
        alt: "Model walking down a colonial street in a colorful embroidered white kurti",
      },
      {
        title: "Rooftop at sunset",
        text: "Fabric that moves with you.",
        alt: "Model spinning on a rooftop in a white kurti embroidered with vivid flowers",
      },
      {
        title: "Studio session",
        text: "Embroidered denim, clean cut.",
        alt: "Model standing in a studio wearing an indigo denim kurti with vivid embroidery",
      },
      {
        title: "Colorful alley",
        text: "Colorful embroidered roses.",
        alt: "Model crossing a cobblestone street in a white kurti embroidered with colorful roses",
      },
      {
        title: "Golden hour",
        text: "Crochet and flowers in the sun.",
        alt: "Backlit portrait of a model in a white blouse and embroidered crochet vest",
      },
    ],
  },

  footer: {
    tagline: "Kurtis and clothing from India in Mexico City, for women who love detail and comfort.",
    shopHeading: "Shop",
    helpHeading: "Help",
    contactHeading: "Contact",
    shopLinks: [
      "Indian kurtis",
      "Floral dresses",
      "Nightwear and winter",
      "Lookbook gallery",
      "Wholesale prices",
    ],
    helpLinks: [
      "Choosing your size",
      "Shipping across Mexico",
      "Exchanges and returns",
      "Embroidery care",
      "Frequently asked questions",
    ],
    location: "Near Lagunilla Metro station, Tepito, Col. Morelos, 06200 Mexico City, CDMX. We ship nationwide.",
    whatsapp: "WhatsApp: +52 56 5552 3049",
    copyright: "© 2026 Dubai Outfits. Mexico City.",
    backToTop: "Back to top",
    paymentsLabel: "Payment methods",
    navShop: "Shop",
    navHelp: "Help",
    navContact: "Contact",
  },

  bag: {
    title: "Your bag",
    titleWholesale: "Your wholesale order",
    close: "Close bag",
    closeWholesale: "Close wholesale order",
    empty: "Your bag is empty.",
    emptyWholesale: "Your wholesale order is empty.",
    emptyHint: "Pick a piece and your size; it shows up here, ready to order on WhatsApp.",
    emptyHintWholesale: (min: number) => `Pick styles, sizes and colors; minimum ${min} pieces per style for wholesale prices.`,
    emptyCta: "See the collection",
    size: "Size",
    color: "Color",
    /** "size M, color Maroon", for the order message and the confirmation; "" when neither. */
    lineDetails: (size: string, color: string) =>
      [size && `size ${size}`, color && `color ${color}`].filter(Boolean).join(", "),
    /** The order's number in the WhatsApp message (the same code the shop sees in its order list). */
    msgOrderCode: (code: string) => `Order #${code}`,
    missing: (n: number) =>
      n === 1 ? "1 more piece of this style for wholesale prices" : `${n} more pieces of this style for wholesale prices`,
    orderBlocked: (min: number) => `To order wholesale, each style needs at least ${min} pieces (you can mix sizes and colors).`,
    remove: "Remove",
    decrease: (name: string) => `Remove one ${name}`,
    increase: (name: string) => `Add one more ${name}`,
    total: "Total",
    priceTbd: "Price to be confirmed",
    totalTbd: "plus pieces with price to be confirmed",
    note: "We'll confirm availability, shipping and payment on WhatsApp. Free shipping in Mexico City over $1,000.",
    noteWholesale: "Wholesale prices per piece. We'll confirm availability, shipping and payment on WhatsApp.",
    order: "Order on WhatsApp",
    modeRetail: "Retail prices",
    modeWholesale: (min: number) => `Wholesale prices · minimum ${min} per style`,
    subtotal: "Subtotal",
    copy: "Copy order",
    copied: "Copied!",
    copiedSr: "Order copied. Paste it into WhatsApp or anywhere you like.",
    copyFailed: "Could not copy",
    send: "Send order",
    clear: "Empty bag",
    clearWholesale: "Empty order",
    view: "View bag",
    viewWholesale: "View order",
    buyNow: "Buy now on WhatsApp",
    msgGreeting: "Hi, I'd like to place this order with Dubai Outfits:",
    msgGreetingWholesale: "Hi, I'd like to place this wholesale order with Dubai Outfits:",
    msgClosing: "Could you confirm availability and shipping? Thank you.",
  },

  whatsappFab: {
    label: "Message us on WhatsApp",
    message: "Hello, I'd like information about your embroidered kurtis",
  },
};

export const copy: Record<"es" | "en", Copy> = { es, en };
