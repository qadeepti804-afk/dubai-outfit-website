/**
 * Textos de interfaz en los dos idiomas.
 * `es` es la referencia: `en` debe tener exactamente la misma forma.
 */
export const es = {
  locale: "es-MX",
  meta: {
    title: "Kurtis y ropa de la India en CDMX · Mayoreo y menudeo | Dubai Outfits",
    description:
      "Kurtis bordados, vestidos, pijamas y ropa interior de la India. Mayoreo desde 6 piezas y menudeo. Cerca del Metro Lagunilla, Tepito, CDMX. Envíos a todo México.",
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
    filterBy: "Filtrar por categoría",
    prevCategories: "Ver categorías anteriores",
    nextCategories: "Ver más categorías",
    colorGroup: "Color",
    sizeGroup: "Talla",
    favorites: "Guardar en favoritos",
    unfavorites: "Quitar de favoritos",
    dialog: "Reseña de producto",
    carousel: "Reseñas de clientas",
    slide: (index: number, total: number) => `${index} de ${total}`,
    prevReview: "Reseña anterior",
    nextReview: "Reseña siguiente",
    pauseReviews: "Pausar reseñas automáticas",
    resumeReviews: "Reanudar reseñas automáticas",
    pickReview: (index: number) => `Ver reseña ${index}`,
    ratingDistribution: "Distribución de calificaciones",
    reviewCarouselRegion: "carrusel",
    slideRole: "diapositiva",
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
      { label: "Colección", href: "#coleccion" },
      { label: "El oficio", href: "#oficio" },
      { label: "Galería", href: "#lookbook" },
      { label: "Reseñas", href: "#resenas" },
      { label: "Preguntas", href: "#faq" },
    ],
    shopNow: "Comprar ahora",
    switchTo: "Switch to English",
    switchLabel: "Cambiar idioma a inglés",
    langShort: "EN",
  },

  hero: {
    badgeNew: "Nuevo",
    badgeCollection: "Colección Primavera–Verano 2026",
    headlineLead: "Bordado mexicano en una silueta que te",
    headlineAccent: "queda perfecta.",
    body: "Kurtis de algodón suave con bordados florales hechos a mano. Cómodos para la oficina, elegantes para la fiesta y listos para cualquier día del año.",
    ctaPrimary: "Comprar la colección",
    ctaSecondary: "Ver la galería",
    assurances: ["Pago en OXXO", "Envío gratis desde $1,000", "Cambios en 7 días"],
    trustStrong: "+12,000 clientas",
    trustRest: " ya lucen Dubai Outfits",
    addToBag: "Agregar a la bolsa",
    ratingBadge: "+2,300 reseñas",
    seal: "HECHO A MANO · BORDADO MEXICANO ·",
    photoAlt: "Modelo luciendo un kurti blanco con bordado floral tradicional",
  },

  social: {
    stats: [
      { to: 12000, decimals: 0, suffix: "+", label: "kurtis vendidos en todo México" },
      { to: 4.9, decimals: 1, suffix: " / 5", label: "calificación promedio de clientas" },
      { to: 48, decimals: 0, suffix: " h", label: "para despachar tu pedido" },
      { to: 7, decimals: 0, suffix: " días", label: "para cambios sin costo" },
    ],
    marquee: [
      "Bordado a mano",
      "Algodón premium",
      "Envío a todo México",
      "Envío en 48 h",
      "Cambios en 7 días",
      "Piezas numeradas",
    ],
    regionLabel: "Cifras de confianza",
  },

  features: {
    eyebrow: "Por qué nos eligen",
    titleLead: "Diseñado para la mujer que ",
    titleAccent: "hace todo.",
    description:
      "Cada pieza combina el bordado hecho a mano con cortes pensados para tu día real: trabajo, familia, amigas y celebraciones.",
    heroHours: "Hasta 14 horas de bordado por pieza",
    heroTitleLead: "Bordado a mano, ",
    heroTitleAccent: "pieza por pieza",
    heroBody:
      "Cada motivo floral se borda a mano con hilo de algodón mercerizado. Por eso ningún kurti es idéntico al otro.",
    heroAlt: "Detalle del bordado blanco hecho a mano en el canesú del kurti rojo",
    items: [
      {
        title: "Algodón premium, todo el día",
        text: "Tela 100% algodón, suave y transpirable. Fresca en verano y con caída fluida para moverte con libertad.",
      },
      {
        title: "Un corte que te favorece",
        text: "Siluetas rectas y amplias que estilizan sin apretar. Tallas M a XL con guía de medidas clara.",
      },
      {
        title: "Del trabajo a la fiesta",
        text: "Combínalo con jeans, pantalón de lino o falda midi. Un kurti, mil looks.",
      },
      {
        title: "Color que dura",
        text: "Hilos resistentes que conservan su brillo. Lávalo en ciclo delicado sin perder forma.",
      },
      {
        title: "Envío a todo México",
        text: "Despachamos en 48 h. Envío gratis desde $1,000 en la CDMX y entrega en 2 a 5 días hábiles.",
        cta: "Ver la colección",
        ctaHref: "#coleccion",
      },
    ],
  },

  products: {
    eyebrow: "Colección 2026",
    titleLead: "Piezas que todas ",
    titleAccent: "quieren llevar.",
    description: "Bordados florales hechos a mano, siluetas cómodas y colores pensados para cada ocasión.",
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
    eyebrow: "Por qué Dubai Outfits",
    titleLead: "Hecho con las manos. ",
    titleAccent: "Pensado para ti.",
    description:
      "Cada pieza pasa por manos artesanas y por un control de calidad antes de llegar a tu puerta. Nada de intermediarios, solo bordado auténtico a un precio justo.",
    photoAlt: "Detalle de bordado floral en tonos rosa y blanco",
    hoursValue: "14 h",
    hoursLabel: "de bordado a mano, en promedio, en cada kurti de nuestra colección.",
    items: [
      {
        title: "Artesanía que se nota",
        text: "Bordado con hilo de algodón mercerizado. Revisamos cada acabado a mano antes de empacar tu pedido.",
      },
      {
        title: "Precio justo, sin intermediarios",
        text: "Vendemos directo desde nuestro taller: calidad de boutique a un precio que sí puedes pagar.",
      },
      {
        title: "Compra con total confianza",
        text: "Pago seguro, cambios en 7 días y garantía contra defectos de fabricación.",
      },
      {
        title: "Paga a tu manera",
        text: "Tarjeta de crédito o débito, OXXO, transferencia SPEI o Mercado Pago.",
      },
    ],
    table: {
      caption: "Comparativa entre Dubai Outfits y la ropa de producción masiva",
      colWhat: "Lo que importa",
      colUs: "Dubai Outfits",
      colThem: "Ropa masiva",
      yes: "Sí",
      rows: [
        { label: "Bordado hecho a mano", them: "Bordado en máquina" },
        { label: "Algodón 100% natural", them: "Mezclas sintéticas" },
        { label: "Piezas numeradas y limitadas", them: "Producción en serie" },
        { label: "Cambios sin complicaciones", them: "Políticas restrictivas" },
      ],
    },
    cta: "Descubrir la colección",
  },

  testimonials: {
    eyebrow: "Reseñas",
    titleLead: "Clientas que ya ",
    titleAccent: "lo lucen.",
    description: "Historias reales de mujeres que encontraron su kurti favorito en Dubai Outfits.",
    summaryScore: "Basado en más de 2,300 reseñas de compra verificada",
    verified: "Reseñas de clientas con compra real.",
    controlsLabel: "Elegir reseña",
    ratingImg: (rating: number) => `Calificación ${rating} de 5`,
    bought: (product: string) => `Compró: ${product}`,
  },

  faq: {
    eyebrow: "Preguntas frecuentes",
    titleLead: "Resolvemos tus ",
    titleAccent: "dudas.",
    description: "Todo lo que necesitas saber antes de tu primera compra.",
    stillTitle: "¿Aún tienes preguntas?",
    stillBody: "Nuestro equipo responde por WhatsApp de lunes a sábado, de 10:00 a 19:00 h.",
    stillCta: "Escribir por WhatsApp",
    items: [
      {
        q: "¿Cuánto tarda mi pedido?",
        a: "Despachamos en 48 horas hábiles. La entrega toma de 2 a 5 días hábiles a cualquier parte de México. Recibirás tu número de guía por correo y WhatsApp.",
      },
      {
        q: "¿Cómo elijo mi talla?",
        a: "Cada producto incluye una guía de medidas de busto, cintura y cadera. Si estás entre dos tallas, elige la mayor para un corte más holgado y cómodo.",
      },
      {
        q: "¿Puedo cambiar o devolver mi compra?",
        a: "Sí. Tienes 7 días desde la entrega para cambios o devoluciones, siempre que la prenda esté sin uso y con sus etiquetas originales.",
      },
      {
        q: "¿Qué formas de pago aceptan?",
        a: "Tarjetas de crédito y débito, OXXO, transferencia SPEI y Mercado Pago. El envío es gratis en compras desde $1,000 en la Ciudad de México.",
      },
      {
        q: "¿Cómo cuido mi kurti bordado?",
        a: "Lávalo a mano o en ciclo delicado con agua fría y del revés. No uses cloro, sécalo a la sombra y plánchalo por el revés con vapor suave.",
      },
      {
        q: "¿El bordado es realmente hecho a mano?",
        a: "Sí. Cada motivo se borda a mano en nuestro taller. Por eso pequeñas variaciones son normales: son las huellas que hacen única cada pieza.",
      },
    ],
  },

  lookbook: {
    eyebrow: "Así se luce",
    titleLead: "Hecho a mano. ",
    titleAccent: "Visto en la calle.",
    description:
      "Modelos con nuestras piezas en la ciudad: bordado que se mueve contigo, de la mañana a la noche.",
    cta: "Ver la colección",
    pause: "Pausar",
    resume: "Reproducir",
    prev: "Foto anterior",
    next: "Foto siguiente",
    goTo: (index: number) => `Ir a la foto ${index}`,
    counter: (index: number, total: number) => `${index} de ${total}`,
    regionLabel: "Galería de modelos con nuestras piezas",
    slides: [
      {
        title: "Centro histórico",
        text: "Paseando con el kurti Flores de Fuego.",
        alt: "Modelo caminando por una calle colonial con un kurti blanco bordado de colores",
      },
      {
        title: "Azotea al atardecer",
        text: "El algodón se mueve contigo.",
        alt: "Modelo girando en una azotea con un kurti blanco bordado con flores vivas",
      },
      {
        title: "Sesión de estudio",
        text: "Denim bordado, corte limpio.",
        alt: "Modelo de pie en estudio con un kurti de denim índigo bordado en tonos vivos",
      },
      {
        title: "Callejón de colores",
        text: "Rosas bordadas a mano.",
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
    tagline: "Kurtis bordados a mano, diseñados en México para mujeres que aman los detalles y la comodidad.",
    shopHeading: "Tienda",
    helpHeading: "Ayuda",
    contactHeading: "Contacto",
    shopLinks: [
      "Kurtis diarios",
      "Colección de fiesta",
      "Línea de oficina",
      "Galería de looks",
      "Nuevos lanzamientos",
    ],
    helpLinks: [
      "Guía de tallas",
      "Envíos a todo México",
      "Cambios y devoluciones",
      "Cuidado del bordado",
      "Preguntas frecuentes",
    ],
    hours: "Lunes a sábado, 10:00 – 19:00 h",
    location: "Cerca del Metro Lagunilla, Tepito, Col. Morelos, 06200 Ciudad de México, CDMX. Enviamos a todo el país.",
    whatsapp: "WhatsApp: +52 56 5552 3049",
    copyright: "© 2026 Dubai Outfits. Hecho con orgullo en México.",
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
      "Embroidered kurtis, dresses, nightwear and undergarments from India. Wholesale from 6 pieces and retail. Near Lagunilla Metro, Tepito, Mexico City. Shipping across Mexico.",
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
    filterBy: "Filter by category",
    prevCategories: "Previous categories",
    nextCategories: "More categories",
    colorGroup: "Color",
    sizeGroup: "Size",
    favorites: "Save to favorites",
    unfavorites: "Remove from favorites",
    dialog: "Product review",
    carousel: "Customer reviews",
    slide: (index: number, total: number) => `${index} of ${total}`,
    prevReview: "Previous review",
    nextReview: "Next review",
    pauseReviews: "Pause automatic reviews",
    resumeReviews: "Resume automatic reviews",
    pickReview: (index: number) => `View review ${index}`,
    ratingDistribution: "Rating distribution",
    reviewCarouselRegion: "carousel",
    slideRole: "slide",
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
      { label: "Collection", href: "#coleccion" },
      { label: "The craft", href: "#oficio" },
      { label: "Lookbook", href: "#lookbook" },
      { label: "Reviews", href: "#resenas" },
      { label: "FAQ", href: "#faq" },
    ],
    shopNow: "Shop now",
    switchTo: "Cambiar a español",
    switchLabel: "Switch language to Spanish",
    langShort: "ES",
  },

  hero: {
    badgeNew: "New",
    badgeCollection: "Spring–Summer 2026 Collection",
    headlineLead: "Mexican embroidery in a silhouette that",
    headlineAccent: " fits you perfectly.",
    body: "Soft cotton kurtis with hand-embroidered florals. Comfortable for the office, elegant for a night out, and ready for any day of the year.",
    ctaPrimary: "Shop the collection",
    ctaSecondary: "View the lookbook",
    assurances: ["Pay with OXXO", "Free shipping over $1,000", "7-day returns"],
    trustStrong: "+12,000 customers",
    trustRest: " already wear Dubai Outfits",
    addToBag: "Add to bag",
    ratingBadge: "+2,300 reviews",
    seal: "HANDMADE · MEXICAN EMBROIDERY ·",
    photoAlt: "Model wearing a white kurti with traditional floral embroidery",
  },

  social: {
    stats: [
      { to: 12000, decimals: 0, suffix: "+", label: "kurtis sold across Mexico" },
      { to: 4.9, decimals: 1, suffix: " / 5", label: "average rating from customers" },
      { to: 48, decimals: 0, suffix: " h", label: "to dispatch your order" },
      { to: 7, decimals: 0, suffix: " days", label: "for free returns" },
    ],
    marquee: [
      "Hand embroidered",
      "Premium cotton",
      "Shipping across Mexico",
      "Ships in 48 h",
      "7-day returns",
      "Numbered pieces",
    ],
    regionLabel: "Trust figures",
  },

  features: {
    eyebrow: "Why they choose us",
    titleLead: "Designed for the woman who ",
    titleAccent: "does it all.",
    description:
      "Every piece pairs hand embroidery with cuts designed for your real day: work, family, friends, and celebrations.",
    heroHours: "Up to 14 hours of embroidery per piece",
    heroTitleLead: "Hand embroidered, ",
    heroTitleAccent: "piece by piece",
    heroBody:
      "Each floral motif is embroidered by hand with mercerized cotton thread. That is why no two kurtis are alike.",
    heroAlt: "Close-up of the white hand embroidery on the red kurti's yoke",
    items: [
      {
        title: "Premium cotton, all day",
        text: "100% cotton fabric, soft and breathable. Cool in summer with a fluid drape that moves with you.",
      },
      {
        title: "A cut that flatters you",
        text: "Straight, relaxed silhouettes that streamline without squeezing. Sizes M to XL with a clear size guide.",
      },
      {
        title: "From work to party",
        text: "Style it with jeans, linen trousers, or a midi skirt. One kurti, a thousand looks.",
      },
      {
        title: "Color that lasts",
        text: "Durable threads that keep their shine. Wash on a delicate cycle without losing shape.",
      },
      {
        title: "Shipping across Mexico",
        text: "We dispatch in 48 h. Free shipping over $1,000 in Mexico City, with delivery in 2 to 5 business days.",
        cta: "See the collection",
        ctaHref: "#coleccion",
      },
    ],
  },

  products: {
    eyebrow: "Collection 2026",
    titleLead: "Pieces everyone ",
    titleAccent: "wants to wear.",
    description: "Hand-embroidered florals, comfortable silhouettes, and colors chosen for every occasion.",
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
    eyebrow: "Why Dubai Outfits",
    titleLead: "Made by hand. ",
    titleAccent: "Made for you.",
    description:
      "Every piece passes through artisan hands and a quality check before it reaches your door. No middlemen, just authentic embroidery at a fair price.",
    photoAlt: "Close-up of floral embroidery in pink and white tones",
    hoursValue: "14 h",
    hoursLabel: "of hand embroidery, on average, in every kurti in our collection.",
    items: [
      {
        title: "Craftsmanship you can see",
        text: "Embroidered with mercerized cotton thread. We check every finish by hand before packing your order.",
      },
      {
        title: "Fair price, no middlemen",
        text: "We sell straight from our workshop: boutique quality at a price you can actually afford.",
      },
      {
        title: "Shop with total confidence",
        text: "Secure payment, 7-day returns, and a warranty against manufacturing defects.",
      },
      {
        title: "Pay your way",
        text: "Credit or debit card, OXXO, SPEI transfer, or Mercado Pago.",
      },
    ],
    table: {
      caption: "Comparison between Dubai Outfits and mass-market clothing",
      colWhat: "What matters",
      colUs: "Dubai Outfits",
      colThem: "Mass market",
      yes: "Yes",
      rows: [
        { label: "Hand embroidery", them: "Machine embroidery" },
        { label: "100% natural cotton", them: "Synthetic blends" },
        { label: "Numbered, limited pieces", them: "Mass production" },
        { label: "No-fuss returns", them: "Restrictive policies" },
      ],
    },
    cta: "Explore the collection",
  },

  testimonials: {
    eyebrow: "Reviews",
    titleLead: "Customers who already ",
    titleAccent: "wear it.",
    description: "Real stories from women who found their favorite kurti at Dubai Outfits.",
    summaryScore: "Based on more than 2,300 verified purchase reviews",
    verified: "Reviews from customers with a real purchase.",
    controlsLabel: "Choose a review",
    ratingImg: (rating: number) => `Rated ${rating} out of 5`,
    bought: (product: string) => `Bought: ${product}`,
  },

  faq: {
    eyebrow: "Frequently asked questions",
    titleLead: "We answer your ",
    titleAccent: "questions.",
    description: "Everything you need to know before your first purchase.",
    stillTitle: "Still have questions?",
    stillBody: "Our team replies on WhatsApp Monday to Saturday, 10:00 – 19:00.",
    stillCta: "Chat on WhatsApp",
    items: [
      {
        q: "How long does my order take?",
        a: "We dispatch within 48 business hours. Delivery takes 2 to 5 business days anywhere in Mexico. You'll get your tracking number by email and WhatsApp.",
      },
      {
        q: "How do I choose my size?",
        a: "Every product includes a bust, waist, and hip measurement guide. If you're between sizes, size up for a looser, more comfortable fit.",
      },
      {
        q: "Can I exchange or return my purchase?",
        a: "Yes. You have 7 days from delivery to exchange or return, as long as the garment is unworn and has its original tags.",
      },
      {
        q: "What payment methods do you accept?",
        a: "Credit and debit cards, OXXO, SPEI transfer, and Mercado Pago. Shipping is free on orders over $1,000 in Mexico City.",
      },
      {
        q: "How do I care for my embroidered kurti?",
        a: "Wash by hand or on a delicate cycle in cold water, inside out. No bleach, dry in the shade, and iron on the reverse with light steam.",
      },
      {
        q: "Is the embroidery really made by hand?",
        a: "Yes. Every motif is embroidered by hand in our workshop. Small variations are normal: they're what make each piece unique.",
      },
    ],
  },

  lookbook: {
    eyebrow: "How it looks",
    titleLead: "Made by hand. ",
    titleAccent: "Seen on the street.",
    description: "Models wearing our pieces around the city: embroidery that moves with you, from morning to night.",
    cta: "Shop the collection",
    pause: "Pause",
    resume: "Play",
    prev: "Previous photo",
    next: "Next photo",
    goTo: (index: number) => `Go to photo ${index}`,
    counter: (index: number, total: number) => `${index} of ${total}`,
    regionLabel: "Gallery of models wearing our pieces",
    slides: [
      {
        title: "Historic downtown",
        text: "Walking in the Fire Flowers kurti.",
        alt: "Model walking down a colonial street in a colorful embroidered white kurti",
      },
      {
        title: "Rooftop at sunset",
        text: "Cotton that moves with you.",
        alt: "Model spinning on a rooftop in a white kurti embroidered with vivid flowers",
      },
      {
        title: "Studio session",
        text: "Embroidered denim, clean cut.",
        alt: "Model standing in a studio wearing an indigo denim kurti with vivid embroidery",
      },
      {
        title: "Colorful alley",
        text: "Roses embroidered by hand.",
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
    tagline: "Hand-embroidered kurtis, designed in Mexico for women who love detail and comfort.",
    shopHeading: "Shop",
    helpHeading: "Help",
    contactHeading: "Contact",
    shopLinks: [
      "Everyday kurtis",
      "Party collection",
      "Office line",
      "Lookbook gallery",
      "New drops",
    ],
    helpLinks: [
      "Size guide",
      "Shipping across Mexico",
      "Exchanges and returns",
      "Embroidery care",
      "Frequently asked questions",
    ],
    hours: "Monday to Saturday, 10:00 – 19:00",
    location: "Near Lagunilla Metro station, Tepito, Col. Morelos, 06200 Mexico City, CDMX. We ship nationwide.",
    whatsapp: "WhatsApp: +52 56 5552 3049",
    copyright: "© 2026 Dubai Outfits. Proudly made in Mexico.",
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
