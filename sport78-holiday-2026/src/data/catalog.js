/**
 * Capa de datos del sitio. Toma el snapshot sincronizado desde sport78.com
 * (src/data/home.json, generado por scripts/sync.mjs) y lo prepara
 * para la UI. Sólo deriva etiquetas y formatea: precios, descuentos, cuotas,
 * envío, fotos y links de compra salen sin cambios del snapshot.
 */
import home from './home.json';

export const STORE_URL = 'https://www.digitalsport.com.ar/sport78';
export const SITE_URL = 'https://www.sport78.com/';
/** Logo oficial de Sport 78, tal como lo publica la web. */
export const logo = home.logo ?? 'https://www.digitalsport.com.ar/files/stores/fdf84e0e45fe2d90772baac67127bd38.png';

/** Textos y colores de marca (la descripción sale del storeObj de la web). */
export const brand = {
  name: 'Sport 78',
  mark: 'SPORT 78',
  tagline: 'Running · Fútbol · Básquet',
  heroLast: 'es Sport 78',
  lede: 'Calzado e indumentaria deportiva para running, fútbol, básquet, rugby, natación y otras disciplinas. Esta Navidad, regalá lo que te hace moverte.',
  xmasIntro: 'Una selección de la tienda pensada para regalar: botines, zapatillas de running y lo que no puede faltar en el bolso.',
  gift: ['Regalá', 'movimiento.'],
  giftText: 'Running, fútbol, básquet, rugby, tenis y más, de las marcas que entrenan con vos. Encontrá el regalo en la tienda Sport 78 y pagalo con tus medios de pago de siempre.',
  marquee: ['La selección navideña', 'Edición Navidad 2026', 'Running', 'Fútbol', 'Básquet', 'Rugby', 'Regalá movimiento'],
  legal: 'Sport 78 · Running · Fútbol · Básquet · Golf · Hockey · Rugby · Natación',
  seoTitle: 'Sport 78 | Calzado e indumentaria deportiva — Edición Navidad 2026',
  seoDescription: 'Tienda Sport 78: calzado e indumentaria deportiva para running, fútbol, básquet, golf, hockey, rugby, natación y otras disciplinas. Nike, adidas, Puma, On, Umbro, Munich y más. Regalos de Navidad 2026.',
  favicon: 'https://www.sport78.com/stores/img/favicon.ico',
  accent: '#ed6406', // color3 de la web: el naranja de marca con mejor contraste
  campaignStrip: /\s*(S78W|S78|SPORT 78|WEB)\s*/g,
  imageHosts: ['https://www.digitalsport.com.ar'],
};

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
  bankPromos: `${STORE_URL}/promociones-bancarias/`,
};

/* ---------- Productos ---------- */

const TYPES = [
  ['ZAPATILLAS', 'Zapatillas', 'shoes'],
  ['BOTINES', 'Botines', 'boots'],
  ['CAMISETA', 'Camiseta', 'apparel'],
  ['REMERA', 'Remera', 'apparel'],
  ['MUSCULOSA', 'Musculosa', 'apparel'],
  ['PANTALON', 'Pantalón', 'apparel'],
  ['SHORT', 'Short', 'apparel'],
  ['CALZA', 'Calza', 'apparel'],
  ['BUZO', 'Buzo', 'apparel'],
  ['CAMPERA', 'Campera', 'apparel'],
  ['MEDIAS', 'Medias', 'apparel'],
  ['PELOTA', 'Pelota', 'gear'],
  ['BOLSO', 'Bolso', 'gear'],
  ['MOCHILA', 'Mochila', 'gear'],
  ['BOTELLA', 'Botella', 'gear'],
  ['GUANTES', 'Guantes', 'gear'],
  ['CANILLERAS', 'Canilleras', 'gear'],
  ['SILBATO', 'Silbato', 'gear'],
  ['PACK', 'Pack', 'gear'],
  ['PERFUMES Y KIT', 'Perfume y kit', 'gift'],
];

export const FILTERS = [
  { id: 'all', label: 'Todo' },
  { id: 'shoes', label: 'Zapatillas' },
  { id: 'boots', label: 'Botines' },
  { id: 'apparel', label: 'Indumentaria' },
  { id: 'gear', label: 'Accesorios' },
  { id: 'gift', label: 'Perfumes y kits' },
  { id: 'sale', label: 'Ofertas' },
];

const BRAND_NAMES = {
  'on running': 'On',
  'ho soccer': 'HO Soccer',
  'ez life': 'EZ Life',
  dribbling: 'Dribbling',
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

/* Curaduría editorial: running y fútbol para el hero, y una mezcla de
   calzado, indumentaria y accesorios para regalar. */
export const heroProducts = pickIds(['754032', '741289', '778993'], featured);
export const christmasSelection = pickIds(
  ['754221', '729948', '719185', '773836', '728113', '722137', '767623', '531547', '759436'],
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

/* El slider de disciplinas de la web no tiene textos alternativos: el nombre
   sale del link de cada banner. */
const CATEGORY_LABELS = [
  [/futbol-femenino/, 'Fútbol femenino'],
  [/futbol/, 'Fútbol'],
  [/basquet/, 'Básquet'],
  [/natacion/, 'Natación'],
  [/outdoor/, 'Outdoor'],
  [/rugby/, 'Rugby'],
  [/running/, 'Running'],
  [/tenis/, 'Tenis'],
  [/padel/, 'Pádel'],
  [/yoga/, 'Yoga'],
];
export const categories = (bannerSections.find((s) => s.layout === 'slider')?.banners ?? []).map((b, i) => ({
  ...b,
  label: CATEGORY_LABELS.find(([re]) => re.test(b.href))?.[1] ?? (b.alt ? brandName(b.alt) : 'Más disciplinas'),
  index: String(i + 1).padStart(2, '0'),
}));

/** Banners de campaña y beneficios publicados hoy en sport78.com (no las disciplinas). */
export const campaigns = allBanners.filter((b) => !categories.some((c) => c.href === b.href && c.image === b.image));

/** Logos de todas las marcas presentes (uno por marca). */
export const brandLogos = [...new Map(products.filter((p) => p.brandLogo).map((p) => [p.brandLogo, { src: p.brandLogo, name: p.brandName }])).values()];

export const syncedAt = home.syncedAt;

/* ---------- Matchday ---------- */

/** Formación titular 4-3-3: la selección navideña completada a 11 con productos publicados. */
const POSITIONS = ['Arquero', 'Defensor', 'Defensor', 'Defensor', 'Defensor', 'Mediocampista', 'Mediocampista', 'Mediocampista', 'Delantero', 'Delantero', 'Delantero'];
export const lineup = pickIds(
  ['728113', '531547', '698829', '767880', '773796', '754221', '729948', '722137', '719185', '778993', '773836'],
  products,
).map((p, i) => ({ ...p, number: i + 1, position: POSITIONS[i] }));

/** Ofertas reales (precio anterior publicado) para el zócalo "en vivo". */
export const liveOffers = products.filter((p) => p.oldPrice);
