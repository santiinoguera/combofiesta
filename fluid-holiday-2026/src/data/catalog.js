/**
 * Capa de datos del sitio. Toma el snapshot sincronizado desde fluid.com.ar
 * (src/data/fluid-home.json, generado por scripts/sync-fluid.mjs) y lo prepara
 * para la UI. Sólo deriva etiquetas y formatea: precios, descuentos, cuotas,
 * envío, fotos y links de compra salen sin cambios del snapshot.
 */
import home from './fluid-home.json';

export const STORE_URL = 'https://www.digitalsport.com.ar/fluid';
export const SITE_URL = 'https://www.fluid.com.ar/';
/** Logo oficial de FLUID, tal como lo publica la web. */
export const logo = home.logo ?? 'https://www.digitalsport.com.ar/files/stores/a9afedb63ccc534494f8dbdfc00b65e5.png';

export const info = {
  phone: home.info?.phone ?? '011-52188166',
  scheduleDays: home.info?.schedule_days ?? 'Lunes a Viernes',
  scheduleHours: home.info?.schedule_hours ?? 'De 9:00 a 17:30 hs',
  instagram: home.info?.instagram,
  facebook: home.info?.facebook,
  twitter: home.info?.twitter,
};

const link = (text, fallback) => home.links.find((l) => l.text === text)?.href ?? fallback;
const absolute = (href) => (href?.startsWith('http') ? href : new URL(href, SITE_URL).href);

export const pages = {
  about: absolute(link('Sobre Nosotros', '/pages/quienes-somos-1/')),
  howToBuy: link('¿Cómo Comprar?', `${STORE_URL}/pages/como-comprar-2/`),
  payments: link('Medios de Pago', `${STORE_URL}/pages/medios-pago-3/`),
  shipping: link('Costos de Envío', `${STORE_URL}/pages/costos-envio-12/`),
  faq: link('Preguntas Frecuentes', `${STORE_URL}/pages/preguntas-frecuentes-13/`),
  contact: absolute(link('CONTACTANOS', '/stores/contact.php')),
  cv: link('DEJANOS TU CV', 'https://forms.gle/bW7CDrQZvw2UQtsT9'),
  afip: home.afip,
  bankPromos: `${STORE_URL}/promociones-bancarias-fluid/`,
};

/* ---------- Productos ---------- */

const TYPES = [
  ['ZAPATILLAS', 'Zapatillas', 'shoes'],
  ['BOTAS', 'Botas', 'shoes'],
  ['ALPARGATAS', 'Alpargatas', 'shoes'],
  ['CHINELAS', 'Chinelas', 'slides'],
  ['OJOTAS', 'Ojotas', 'slides'],
  ['REMERA', 'Remera', 'tees'],
  ['MUSCULOSA', 'Musculosa', 'tees'],
  ['BERMUDA', 'Bermuda', 'bottoms'],
  ['SHORT BAÑO', 'Short de baño', 'swim'],
  ['SHORT', 'Short', 'bottoms'],
  ['VESTIDO', 'Vestido', 'dresses'],
  ['MALLA', 'Malla', 'swim'],
  ['BIKINI', 'Bikini', 'swim'],
];

export const FILTERS = [
  { id: 'all', label: 'Todo' },
  { id: 'shoes', label: 'Zapatillas' },
  { id: 'tees', label: 'Remeras' },
  { id: 'bottoms', label: 'Bermudas' },
  { id: 'dresses', label: 'Vestidos' },
  { id: 'swim', label: 'Mallas' },
  { id: 'slides', label: 'Chinelas' },
  { id: 'sale', label: 'Ofertas' },
];

const BRAND_NAMES = {
  'dc shoes': 'DC Shoes',
  rvca: 'RVCA',
  'this is bp': 'This is BP',
  osiris: 'Osiris',
};
const brandName = (b) =>
  BRAND_NAMES[b.toLowerCase()] ?? b.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/* Fondos claros por producto: las fotos de DigitalSport vienen sobre blanco,
   y con mix-blend-mode: multiply el blanco toma el color del escenario. */
const STAGES = ['silver', 'ice', 'bone', 'frost', 'blush', 'graphite-light'];
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const ars = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
export const money = (n) => `$${ars.format(n)}`;

function toProduct(p, group) {
  const type = TYPES.find(([w]) => p.title.toUpperCase().startsWith(w + ' '));
  const name = type ? p.title.slice(type[0].length).trim() : p.title;
  const dues = /(\d+)\s*CUOTAS DE \$(\d+)/i.exec(p.dues ?? '');
  return {
    ...p,
    group,
    name,
    typeLabel: type?.[1] ?? 'Producto',
    category: type?.[2] ?? 'other',
    brandName: brandName(p.brand),
    priceLabel: money(p.price),
    oldPriceLabel: p.oldPrice ? money(p.oldPrice) : null,
    duesLabel: dues ? `${dues[1]} cuotas de ${money(Number(dues[2]))}` : p.dues,
    onSale: Boolean(p.oldPrice || p.tags.includes('Oferta')),
    // Etiquetas comerciales visibles (la de "Oferta" se representa con el % de descuento)
    badges: p.tags.filter((t) => t !== 'Oferta' || !p.discount),
    stage: STAGES[hash(p.brand.toLowerCase()) % STAGES.length],
    hoverImage: p.images.find((src) => src !== p.image) ?? null,
    // Todas las fotos del producto con su miniatura de 80×80
    gallery: p.images.map((src, i) => ({ src, thumb: p.thumbs?.[i] ?? src })),
  };
}

const productSections = home.sections.filter((s) => s.type === 'products');
export const featured = (productSections[0]?.products ?? []).map((p) => toProduct(p, 'featured'));
export const apparel = (productSections[1]?.products ?? []).map((p) => toProduct(p, 'apparel'));
export const products = [...new Map([...featured, ...apparel].map((p) => [p.id, p])).values()];

const byId = new Map(products.map((p) => [p.id, p]));
/**
 * Devuelve los productos de la lista que siguen publicados. Si alguno dejó de
 * estar en la portada real, se completa con otros publicados de `pool` para
 * mantener la composición (nunca se muestra un producto que no exista).
 */
const pickIds = (ids, pool, exclude = []) => {
  const found = ids.map((id) => byId.get(id)).filter(Boolean);
  const used = new Set([...found, ...exclude].map((p) => p.id));
  for (const p of pool) {
    if (found.length >= ids.length) break;
    if (!used.has(p.id)) found.push(p) && used.add(p.id);
  }
  return found;
};

/* Curaduría editorial: zapatillas icónicas para el hero, y una mezcla de
   calzado e indumentaria para regalar. */
export const heroProducts = pickIds(['707026', '775012', '451911'], featured);
export const christmasSelection = pickIds(
  ['719157', '741970', '761836', '774454', '763802', '621620', '719148', '761005', '746553'],
  [...featured.filter((p) => p.onSale), ...apparel, ...featured],
  heroProducts,
);

export const budgets = [
  { id: 'b1', label: 'Hasta $60.000', test: (p) => p.price <= 60000 },
  { id: 'b2', label: '$60.000 a $150.000', test: (p) => p.price > 60000 && p.price <= 150000 },
  { id: 'b3', label: 'Más de $150.000', test: (p) => p.price > 150000 },
].map((b) => ({ ...b, items: products.filter(b.test).sort((a, z) => a.price - z.price) }));

/* ---------- Banners ---------- */

const bannerSections = home.sections.filter((s) => s.type === 'banners');
const allBanners = bannerSections.flatMap((s) => s.banners);

const CATEGORY_LABELS = {
  'FLUID W BUZOS': 'Buzos',
  'FLUID W REMERAS': 'Remeras',
  'FLUID W CAMPERAS': 'Camperas',
  SHOES: 'Zapatillas',
  OJOTAS: 'Ojotas',
  'FLUID WEB BACKPACK': 'Mochilas',
  'FLUID WEB GORRAS': 'Gorras',
  'SHORT BAÑO': 'Shorts de baño',
};
export const categories = (bannerSections.find((s) => s.banners.length > 4)?.banners ?? []).map((b, i) => ({
  ...b,
  label: CATEGORY_LABELS[b.alt] ?? (b.alt ? brandName(b.alt) : 'Descubrí más'),
  index: String(i + 1).padStart(2, '0'),
}));

/** Banners de campaña y beneficios publicados hoy en fluid.com.ar (no las categorías). */
export const campaigns = allBanners.filter((b) => !categories.some((c) => c.href === b.href && c.image === b.image));

/** Logos de todas las marcas presentes (uno por marca). */
export const brandLogos = [...new Map(products.filter((p) => p.brandLogo).map((p) => [p.brandLogo, { src: p.brandLogo, name: p.brandName }])).values()];

export const syncedAt = home.syncedAt;
