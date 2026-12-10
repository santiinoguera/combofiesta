/**
 * Sincroniza el catálogo con la portada real de Kingu (https://www.kingu.com.ar/, Tiendanube).
 * Precios, cuotas, fotos y links de compra se copian TAL CUAL: no se calcula nada.
 *
 *   node scripts/sync.mjs            → falla si no puede leer la web
 *   node scripts/sync.mjs --soft     → si falla, conserva el último snapshot
 *   node scripts/sync.mjs archivo.html → parsea un HTML guardado
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SOURCE = process.env.SYNC_SOURCE ?? 'https://www.kingu.com.ar/';
const OUT = fileURLToPath(new URL('../src/data/home.json', import.meta.url));
const soft = process.argv.includes('--soft');
const fileArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
/** Horas que se conserva un producto que dejó de aparecer en la portada. */
const KEEP_HOURS = Number(process.env.SYNC_KEEP_HOURS ?? 24);

const decode = (s = '') =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/&Ntilde;/g, 'Ñ');

const pick = (re, s, i = 1) => {
  const m = re.exec(s);
  return m ? m[i] : null;
};

/**
 * Lector de la portada de Kingu (Tiendanube). Toma cada sección de la home
 * (data-store="home-…"): productos con sus variantes (precio, precio
 * anterior, precio con transferencia, cuotas sin interés tal como se
 * muestran, fotos de todas las variantes) y banners con su link e imagen.
 */
const abs = (u) => (u?.startsWith('//') ? 'https:' + u : u);
/** El srcset de Tiendanube trae varios tamaños: elijo el más grande y uno chico. */
function srcset(attr) {
  const list = decode(attr ?? '').split(',').map((x) => x.trim().split(/\s+/)).filter(([u]) => u).map(([u, w]) => [abs(u), parseInt(w) || 0]);
  list.sort((a, b) => a[1] - b[1]);
  return { large: list.at(-1)?.[0] ?? null, small: (list.find(([, w]) => w >= 480) ?? list.at(-1))?.[0] ?? null };
}
const text = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const size = (u, sz) => u?.replace(/-\d+-\d+\.webp/, `-${sz}.webp`);

function parseProduct(block, seenAt) {
  const id = pick(/data-product-id="(\d+)"/, block);
  const variants = JSON.parse(decode(pick(/data-variants="([^"]*)"/, block) ?? '[]'));
  const v = variants.find((x) => x.available) ?? variants[0] ?? {};
  const href = pick(/<a href="([^"]+)"[^>]*class="js-product-item-image-link/, block) ?? pick(/<a href="(https:\/\/[^"]+\/productos\/[^"]+)"/, block);
  const title = text(pick(/class="js-item-name[^"]*"[^>]*>([\s\S]*?)<\/div>/, block) ?? '').replace(/\.$/, '');
  const imgs = [...block.matchAll(/<img[^>]*data-srcset="([^"]+)"[^>]*class="[^"]*js-product-item-image-private/g)].map((m) => srcset(m[1]));
  const variantImgs = [...new Set(variants.map((x) => abs(x.image_url)).filter(Boolean))];
  const images = [...new Set([...imgs.map((i) => size(i.large, '1024-1024')), ...variantImgs])].filter(Boolean);
  const dues = pick(/class="js-max-installments product-installments[^"]*">([\s\S]*?)<\/div>/, block);
  const old = v.compare_at_price_number && v.compare_at_price_number > v.price_number ? v.compare_at_price_number : null;
  const colors = [...new Set(variants.map((x) => x.option1).filter(Boolean))];
  const sizes = [...new Set(variants.map((x) => x.option0).filter(Boolean))];
  const available = variants.some((x) => x.available);
  return {
    seenAt,
    id,
    sku: v.sku ?? '',
    title,
    brand: 'kingu',
    price: v.price_number,
    oldPrice: old,
    discount: v.discount_percentage_number ? `${v.discount_percentage_number}% OFF` : null,
    dues: dues ? text(dues) : null,
    transfer: v.price_with_payment_discount_short && v.price_with_payment_discount_short !== v.price_short ? `${v.price_with_payment_discount_short.replace(/,00$/, '')} con transferencia` : null,
    freeShipping: false,
    tags: available ? [] : ['Sin stock'],
    href,
    image: images[0] ?? null,
    images,
    thumbs: images.map((u) => size(u, '480-0')),
    colors,
    sizes,
    brandLogo: null,
  };
}

export function parseHome(html, seenAt = new Date().toISOString()) {
  const parts = html.split(/(?=<section[^>]*data-store="home-)/).slice(1);
  const sections = [];
  for (const part of parts) {
    const store = pick(/data-store="(home-[a-z-]+)"/, part);
    const body = part.split(/<\/section>/)[0] + (store === 'home-product-main' ? '' : '');
    if (store.startsWith('home-products')) {
      const blocks = part.split(/(?=<div class="js-item-product)/).slice(1);
      const products = [];
      for (const b of blocks) {
        const p = parseProduct(b, seenAt);
        if (p.id && p.price && !products.some((q) => q.id === p.id)) products.push(p);
      }
      const title = text(pick(/<h2[^>]*>([\s\S]*?)<\/h2>/, part) ?? '');
      if (products.length) sections.push({ type: 'products', store, title, products });
    } else if (store.startsWith('home-banner') || store === 'home-slider') {
      // en Tiendanube el bloque móvil repite los banners: se queda la primera versión y se suma su imagen móvil
      const banners = [];
      for (const m of part.matchAll(/(?:<a href="([^"]*)"[^>]*>\s*)?<div class="(?:textbanner-image|slider-slide)[^"]*"[^>]*>\s*<img[^>]*data-srcset="([^"]+)"[^>]*alt="([^"]*)"/g)) {
        const { large } = srcset(m[2]);
        banners.push({ href: m[1] ? decode(m[1]) : null, image: large, alt: decode(m[3]) });
      }
      for (const m of part.matchAll(/<div class="slider-slide">\s*(?:<a href="([^"]*)"[^>]*>\s*)?<img[^>]*data-srcset="([^"]+)"[^>]*alt="([^"]*)"/g)) {
        const { large } = srcset(m[2]);
        if (!banners.some((b) => b.image === large)) banners.push({ href: m[1] ? decode(m[1]) : null, image: large, alt: decode(m[3]) });
      }
      // slider móvil (Tiendanube publica una imagen vertical aparte)
      const mob = [...(part.split('js-home-slider-mobile')[1] ?? '').matchAll(/<div class="slider-slide">\s*(?:<a[^>]*>\s*)?<img[^>]*?\ssrcset="([^"]+)"/g)].map((m) => srcset(m[1]).large);
      mob.forEach((u, i) => banners[i] && !banners[i].mobile && (banners[i].mobile = u));
      const seen = new Set();
      const uniq = banners.filter((b) => b.image && !seen.has(b.image) && seen.add(b.image));
      if (uniq.length) sections.push({ type: 'banners', store, layout: store.replace('home-', ''), banners: uniq });
    } else if (store === 'home-video') {
      const yt = pick(/data-video="([^"]+)"/, part);
      if (yt) sections.push({ type: 'video', store, youtube: yt });
    } else if (store === 'home-welcome-message') {
      sections.push({ type: 'welcome', store, title: text(pick(/<h2[^>]*>([\s\S]*?)<\/h2>/, part) ?? '') });
    }
  }
  const org = JSON.parse(pick(/<script type="application\/ld\+json"[^>]*>\s*(\{\s*"@context": "https:\/\/schema.org", "@type": "Organization"[\s\S]*?)<\/script>/, html.replace(/\s+/g, ' ')) ?? '{}');
  const adbar = [...new Set([...(pick(/<section class="js-adbar[\s\S]*?<\/section>/, html, 0) ?? '').matchAll(/<span class="adbar-message[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map((m) => text(m[1])).filter(Boolean))];
  const menu = [...new Map([...html.matchAll(/<a[^>]*href="(https:\/\/www\.kingu\.com\.ar\/[^"]*)"[^>]*>([^<]{1,60})<\/a>/g)].map((m) => [decode(m[2]).trim(), m[1]])).entries()].map(([t, href]) => ({ text: t, href }));
  const footer = pick(/<footer[\s\S]*?<\/footer>/, html, 0) ?? '';
  const info = {
    whatsapp: pick(/href="(https:\/\/wa\.me\/\d+)"/, html),
    phone: pick(/wa\.me\/(\d+)/, html),
    address: text(pick(/(Rioja[^<|]*)/, footer) ?? '') || null,
    instagram: (org.sameAs ?? []).find((u) => u.includes('instagram')),
    tiktok: (org.sameAs ?? []).find((u) => u.includes('tiktok')),
  };
  // logos de medios de pago y sello del pie, como los publica la web
  const footerImages = [...footer.matchAll(/<img[^>]*>/g)].map((m) => ({ src: abs(pick(/data-src="([^"]+)"/, m[0])), alt: decode(pick(/alt="([^"]*)"/, m[0]) ?? '') })).filter((i) => i.src);
  const consumer = pick(/href="(https:\/\/www\.argentina\.gob\.ar\/produccion\/defensadelconsumidor[^"]*)"/, html);
  return { source: SOURCE, syncedAt: new Date().toISOString(), info, logo: org.logo ?? null, footerImages, adbar, consumer, links: menu, sections };
}

/**
 * La portada de FLUID rota productos en cada carga. Se lee varias veces y se
 * unen los resultados (por ID de producto) para no perder ninguna foto.
 */
function merge(base, next) {
  // Los IDs de widget cambian en cada carga: se emparejan por posición y tipo.
  next.sections.forEach((sec, i) => {
    const prev = base.sections[i]?.type === sec.type ? base.sections[i] : null;
    if (!prev) return base.sections.push(sec);
    if (sec.type === 'products') {
      for (const p of sec.products) {
        const i = prev.products.findIndex((q) => q.id === p.id);
        if (i === -1) prev.products.push(p);
        else if ((p.seenAt ?? '') >= (prev.products[i].seenAt ?? '')) prev.products[i] = p; // manda la lectura más reciente
      }
    } else if (sec.banners) {
      for (const b of sec.banners) {
        if (!prev.banners.some((q) => q.href === b.href && q.image === b.image)) prev.banners.push(b);
      }
    }
  });
  return base;
}

const PASSES = Number(process.env.SYNC_PASSES ?? 1);
const fetchHome = () =>
  fetch(SOURCE, { headers: { 'User-Agent': 'site-sync/1.0' } }).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  });

async function main() {
  try {
    // 1) lecturas nuevas (web o archivos HTML guardados)
    let fresh;
    const pages = fileArgs.length
      ? await Promise.all(fileArgs.map(async (f) => parseHome(await readFile(f, 'utf8'))))
      : await (async () => {
          const out = [];
          for (let i = 0; i < PASSES; i++) out.push(parseHome(await fetchHome()));
          return out;
        })();
    for (const page of pages) fresh = fresh ? merge(fresh, page) : page;

    // 2) se suman los productos vistos en sincronizaciones anteriores (< KEEP_HOURS)
    let data = fresh;
    try {
      const prev = JSON.parse(await readFile(OUT, 'utf8'));
      const limit = new Date(Date.now() - KEEP_HOURS * 3600e3).toISOString();
      for (const sec of prev.sections) if (sec.products) sec.products = sec.products.filter((p) => (p.seenAt ?? prev.syncedAt) >= limit);
      data = merge(prev, fresh);
      Object.assign(data, { syncedAt: fresh.syncedAt, info: fresh.info, logo: fresh.logo, footerImages: fresh.footerImages, adbar: fresh.adbar, consumer: fresh.consumer, links: fresh.links });
    } catch {}
    const count = data.sections.reduce((n, s) => n + (s.products?.length ?? 0), 0);
    if (!count) throw new Error('No se encontraron productos: cambió el HTML de la portada.');
    await writeFile(OUT, JSON.stringify(data, null, 1) + '\n');
    console.log(`✓ Kingu: ${count} productos, ${data.sections.length} widgets → src/data/home.json`);
  } catch (err) {
    if (soft) {
      console.warn(`⚠ No se pudo sincronizar con ${SOURCE} (${err.message}). Se usa el último snapshot.`);
    } else {
      console.error(err);
      process.exit(1);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
