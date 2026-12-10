/**
 * Capa de datos del sitio. Toma el snapshot sincronizado desde kingu.com.ar
 * (src/data/home.json, generado por scripts/sync.mjs) y lo prepara para la UI.
 * Sólo deriva etiquetas y formatea: precios, cuotas, precio con transferencia,
 * fotos y links de compra salen sin cambios del snapshot.
 */
import home from './home.json';

export const SITE_URL = 'https://www.kingu.com.ar/';
/** La tienda Kingu corre en Tiendanube: el catálogo completo vive en /productos/. */
export const STORE_URL = 'https://www.kingu.com.ar/productos/';
/** Logo oficial de Kingu, tal como lo publica la web. */
export const logo = home.logo;

/** Textos y colores de marca (el acento es el --accent-color de la web). */
export const brand = {
  name: 'Kingu',
  mark: 'KINGU',
  tagline: 'Kingu Studios · Est. 2021',
  heroLast: 'es Kingu',
  lede: 'Remeras oversize, musculosas, camisas, bermudas y conjuntos de Kingu Studios, Rosario. Esta Navidad, regalá lo que se usa todo el verano.',
  xmasIntro: 'Una selección de la tienda pensada para regalar: lo nuevo de Summer 2026, lo recién cocinado y los básicos que no fallan.',
  gift: ['Regalá', 'el verano.'],
  giftText: 'Summer 2026 ya está en la tienda. Encontrá el regalo en kingu.com.ar y pagalo con los medios de pago de siempre.',
  marquee: ['La selección navideña', 'Edición Navidad 2026', 'Summer 2026', 'Recién cocinado', 'Kingu Studios', 'Regalá el verano'],
  legal: 'Kingu Studios · Est. 2021 · Rosario',
  seoTitle: 'Kingu | Kingu Studios — Edición Navidad 2026',
  seoDescription: 'Tienda Kingu: remeras oversize, musculosas, camisas, bermudas, pantalones y conjuntos de Kingu Studios. Summer 2026 y regalos de Navidad.',
  favicon: logo,
  accent: '#ff2a14',
  campaignStrip: /\s*(Banner de kingu|Carrusel \d+)\s*/gi,
  imageHosts: ['https://acdn-us.mitiendanube.com', 'https://d26lpennugtm8s.cloudfront.net'],
  /** Las fotos de Kingu son de modelo y en vertical: se muestran a sangre. */
  photos: 'cover',
  /** El logo de la web es blanco. */
  logoTone: 'light',
};

const link = (text) => home.links.find((l) => l.text.toLowerCase() === text.toLowerCase())?.href;

export const info = {
  phone: home.info?.phone ?? null,
  whatsapp: home.info?.whatsapp ?? null,
  address: home.info?.address ?? null,
  instagram: home.info?.instagram,
  tiktok: home.info?.tiktok,
};

export const pages = {
  about: link('Quienes Somos') ?? `${SITE_URL}quienes-miera-somos/`,
  stores: link('LOCALES') ?? `${SITE_URL}locales/`,
  wholesale: link('Venta Mayorista') ?? `${SITE_URL}venta-mayorisa/`,
  jobs: link('Trabaja Con Nosotros') ?? `${SITE_URL}trabaja-con-nosotros/`,
  shipping: link('Políticas de Envio') ?? `${SITE_URL}politicas-de-envio/`,
  returns: link('Políticas de Cambio') ?? `${SITE_URL}politica-de-devolucion/`,
  privacy: link('Políticas De Privacidad') ?? `${SITE_URL}politica-de-privacidad/`,
  contact: `${SITE_URL}contacto/`,
  consumer: home.consumer,
};

/** Mensajes de la barra superior de la web, sin cambios. */
export const adbar = home.adbar ?? [];

/** Columnas del pie (mismos links que la web). */
export const footerColumns = [
  {
    title: 'Contacto',
    items: [
      info.whatsapp && { text: `WhatsApp ${info.phone}`, href: info.whatsapp },
      info.address && { text: info.address, href: pages.stores },
      { text: 'Contactanos', href: pages.contact },
    ].filter(Boolean),
  },
  {
    title: 'Ayuda',
    items: [
      { text: 'Políticas de envío', href: pages.shipping },
      { text: 'Políticas de cambio', href: pages.returns },
      { text: 'Políticas de privacidad', href: pages.privacy },
    ],
  },
  {
    title: 'Kingu',
    items: [
      { text: 'Quiénes somos', href: pages.about },
      { text: 'Locales', href: pages.stores },
      { text: 'Venta mayorista', href: pages.wholesale },
      { text: 'Trabajá con nosotros', href: pages.jobs },
    ],
  },
];

/* ---------- Productos ---------- */

const TYPES = [
  ['REMERA', 'Remera', 'tees'],
  ['MUSCULOSA', 'Musculosa', 'tees'],
  ['CHOMBA', 'Chomba', 'tees'],
  ['CAMISA', 'Camisa', 'shirts'],
  ['BERMUDA', 'Bermuda', 'bottoms'],
  ['SHORT', 'Short', 'bottoms'],
  ['PANTALON', 'Pantalón', 'bottoms'],
  ['JEAN', 'Jean', 'bottoms'],
  ['CONJUNTO', 'Conjunto', 'sets'],
  ['BUZO', 'Buzo', 'layers'],
  ['CAMPERA', 'Campera', 'layers'],
  ['SWEATER', 'Sweater', 'layers'],
  ['PIN', 'Pin', 'gear'],
  ['GORRA', 'Gorra', 'gear'],
  ['MEDIAS', 'Medias', 'gear'],
];

export const FILTERS = [
  { id: 'all', label: 'Todo' },
  { id: 'tees', label: 'Remeras' },
  { id: 'shirts', label: 'Camisas' },
  { id: 'bottoms', label: 'Bermudas y shorts' },
  { id: 'sets', label: 'Conjuntos' },
  { id: 'layers', label: 'Abrigo' },
  { id: 'gear', label: 'Accesorios' },
  { id: 'sale', label: 'Ofertas' },
];

const STAGES = ['silver', 'ice', 'bone', 'frost', 'blush', 'graphite-light'];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const ars = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
export const money = (n) => `$${ars.format(n)}`;

function toProduct(p, group) {
  const type = TYPES.find(([w]) => p.title.toUpperCase().startsWith(w + ' '));
  const name = type ? p.title.slice(type[0].length).trim() : p.title;
  return {
    ...p,
    group,
    name,
    typeLabel: type?.[1] ?? 'Producto',
    category: type?.[2] ?? 'other',
    brandName: 'Kingu',
    priceLabel: money(p.price),
    oldPriceLabel: p.oldPrice ? money(p.oldPrice) : null,
    duesLabel: p.dues,
    transferLabel: p.transfer,
    onSale: Boolean(p.oldPrice),
    badges: p.tags,
    stage: STAGES[hash(p.id) % STAGES.length],
    hoverImage: p.images.find((src) => src !== p.image) ?? null,
    gallery: p.images.map((src, i) => ({ src, thumb: p.thumbs?.[i] ?? src })),
  };
}

const productSections = home.sections.filter((s) => s.type === 'products');
export const featured = (productSections[0]?.products ?? []).map((p) => toProduct(p, 'new'));
export const fresh = (productSections[1]?.products ?? []).map((p) => toProduct(p, 'featured'));
export const products = [...new Map([...featured, ...fresh].map((p) => [p.id, p])).values()];
/** Títulos de las listas tal como los escribe la web ("SUMMER 2026", "RECIEN COCINADO"). */
export const listTitles = productSections.map((s) => s.title);

const byId = new Map(products.map((p) => [p.id, p]));
const pickIds = (ids, pool, exclude = []) => {
  const found = ids.map((id) => byId.get(id)).filter(Boolean);
  const used = new Set([...found, ...exclude].map((p) => p.id));
  for (const p of pool) {
    if (found.length >= ids.length) break;
    if (!used.has(p.id)) found.push(p) && used.add(p.id);
  }
  return found;
};

/* Curaduría editorial: conjunto, camisa y bermuda para el hero; mezcla de
   remeras, camisas y bermudas para regalar. */
export const heroProducts = pickIds(['377149651', '382891857', '374894569'], products);
export const christmasSelection = pickIds(
  ['383876245', '382892242', '382894398', '382896530', '376860450', '382899586', '382895645', '376874165', '358307018'],
  products,
  heroProducts,
);

export const budgets = [
  { id: 'b1', label: 'Hasta $50.000', test: (p) => p.price <= 50000 },
  { id: 'b2', label: '$50.000 a $80.000', test: (p) => p.price > 50000 && p.price <= 80000 },
  { id: 'b3', label: 'Más de $80.000', test: (p) => p.price > 80000 },
].map((b) => ({ ...b, items: products.filter(b.test).sort((a, z) => a.price - z.price) }));

/* ---------- Banners ---------- */

const bannersOf = (store) => home.sections.find((s) => s.store === store)?.banners ?? [];
const menuLabel = (href) => home.links.find((l) => l.href === href)?.text;
const pretty = (t) => t.toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

/** Categorías: los banners promocionales de la web, que linkean a cada categoría. */
export const categories = bannersOf('home-banner-promotional').map((b, i) => ({
  ...b,
  label: pretty(menuLabel(b.href) ?? 'Ver más'),
  index: String(i + 1).padStart(2, '0'),
}));

/** Campañas: el carrusel principal y los banners de categorías de la home. */
export const campaigns = [...bannersOf('home-slider'), ...bannersOf('home-banner-categories')];

/** Galería "Ustedes": el título y los banners de la sección de comunidad. */
export const community = {
  title: home.sections.find((s) => s.type === 'welcome')?.title ?? 'Ustedes',
  banners: bannersOf('home-banner-news'),
};
export const video = home.sections.find((s) => s.type === 'video')?.youtube ?? null;

/** Logos de medios de pago y sello, tal como los muestra el pie de la web. */
const PAY_NAMES = { visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', diners: 'Diners', cash: 'Efectivo', custom: 'Otros medios', nativa: 'Nativa', maestro: 'Maestro', visadebit: 'Visa Débito', 'mastercard-debit': 'Mastercard Débito' };
export const brandLogos = (home.footerImages ?? []).map((i) => ({
  src: i.src,
  name: PAY_NAMES[i.alt] ?? i.alt.replace(/^ar_/, '').replace(/^api_\d+$/, 'Medio de pago').replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
}));

export const syncedAt = home.syncedAt;

/** Menú: las categorías principales de la web (las que van en mayúsculas). */
export const menuItems = [
  { label: 'Selección navideña', href: '#christmas', note: 'Regalos' },
  { label: 'Catálogo', href: '#catalogo', note: 'Destacados' },
  ...home.links
    .filter((l) => l.text === l.text.toUpperCase() && /[A-Z]/.test(l.text) && !l.text.startsWith('VER '))
    .filter((l, i, all) => all.findIndex((x) => x.href === l.href) === i)
    .map((l, i) => ({ label: pretty(l.text), href: l.href, note: String(i + 1).padStart(2, '0') })),
];
export const menuFoot = [
  { text: 'Ir a la tienda ↗', href: STORE_URL },
  { text: 'Envíos', href: pages.shipping },
  { text: 'Cambios', href: pages.returns },
  info.whatsapp && { text: `WhatsApp ${info.phone}`, href: info.whatsapp },
].filter(Boolean);
