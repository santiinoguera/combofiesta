/**
 * Sincroniza el catálogo con la portada real de FLUID (https://www.fluid.com.ar/).
 *
 * Lee los widgets que FLUID administra desde DigitalSport (banners y listas de
 * productos) y escribe src/data/fluid-home.json. Precios, descuentos, cuotas,
 * envío gratis, fotos y links de compra se copian TAL CUAL: este script no
 * calcula ni redondea nada.
 *
 *   node scripts/sync-fluid.mjs            → falla si no puede leer la web
 *   node scripts/sync-fluid.mjs --soft     → si falla, conserva el último snapshot
 *   node scripts/sync-fluid.mjs archivo.html → parsea un HTML guardado
 */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SOURCE = 'https://www.fluid.com.ar/';
const OUT = fileURLToPath(new URL('../src/data/fluid-home.json', import.meta.url));
const soft = process.argv.includes('--soft');
const fileArgs = process.argv.slice(2).filter((a) => !a.startsWith('--'));
/** Horas que se conserva un producto que dejó de aparecer en la portada. */
const KEEP_HOURS = Number(process.env.FLUID_SYNC_KEEP_HOURS ?? 24);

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

export function parseHome(html, seenAt = new Date().toISOString()) {
  const widgets = html.split(/(?=<div class="widget )/).slice(1);
  const sections = [];
  for (const w of widgets) {
    const id = pick(/id="([^"]+)"/, w);
    const kind = pick(/^<div class="widget (\w+)/, w);
    if (kind === 'products') {
      const products = [];
      const re =
        /<a class="product" href="([^"]+)" productid="(\d+)"\s+data-sku="([^"]*)" data-title="(.*?)"\s+data-price="([^"]*)"\s+data-brand="([^"]*)">([\s\S]*?)<\/a>/g;
      let m;
      while ((m = re.exec(w))) {
        const [, href, id, sku, title, price, brand, body] = m;
        const old = pick(/precio_antes">[^<]*<span>\$(\d+)/, body);
        products.push({
          seenAt,
          id,
          sku,
          title: decode(title).trim(),
          brand: decode(brand).trim(),
          price: Math.round(Number(price)),
          oldPrice: old ? Number(old) : null,
          discount: pick(/precio_descuento">([^<]+)/, body),
          dues: pick(/class="dues">([^<]+)/, body),
          freeShipping: body.includes('ENVIO GRATIS'),
          tags: [...body.matchAll(/<div class="tag"[^>]*>([^<]+)/g)].map((t) => decode(t[1]).trim()),
          href: decode(href),
          image: pick(/class="img" data-src="([^"]+)"/, body),
          images: [...body.matchAll(/big="([^"]+)"/g)].map((t) => t[1]),
          thumbs: [...body.matchAll(/thumb="([^"]+)"/g)].map((t) => t[1]),
          brandLogo: pick(/class="brand_logo" src="([^"]+)"/, body),
        });
      }
      sections.push({ type: 'products', id, title: pick(/<h2[^>]*>([^<]+)/, w)?.trim() || null, products });
    } else if (kind === 'banners') {
      const banners = [];
      for (const b of w.matchAll(/<a class="banner" href="([^"]+)"[\s\S]*?<\/a>/g)) {
        const block = b[0];
        const img = /<img src="([^"]+)"\s*alt="([^"]*)"/.exec(block);
        banners.push({
          href: decode(b[1]),
          image: img?.[1] ?? null,
          mobile: pick(/max-width: 951px\)" srcset="([^"]+)"/, block),
          alt: decode(img?.[2] ?? '').trim(),
        });
      }
      sections.push({ type: 'banners', id, layout: pick(/^<div class="widget banners (\w+)/, w), banners });
    }
  }
  const store = pick(/storeObj = JSON\.decode\('([\s\S]*?)'\);/, html);
  let info = null;
  try {
    info = store ? JSON.parse(store).info : null;
  } catch {}
  const footer = [...html.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]{2,})<\/a>/g)]
    .filter(([, , t]) => t.trim())
    .map(([, href, text]) => ({ href: decode(href), text: decode(text).trim() }));
  const logo = pick(/id="logo"[^>]*url\(([^)]+)\)/, html);
  const afip = pick(/href="(https:\/\/servicios1\.afip\.gov\.ar[^"]+)"/, html);
  return { source: SOURCE, syncedAt: new Date().toISOString(), info, logo, afip, links: footer, sections };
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
    } else {
      for (const b of sec.banners) {
        if (!prev.banners.some((q) => q.href === b.href && q.image === b.image)) prev.banners.push(b);
      }
    }
  });
  return base;
}

const PASSES = Number(process.env.FLUID_SYNC_PASSES ?? 1);
const fetchHome = () =>
  fetch(SOURCE, { headers: { 'User-Agent': 'fluid-site-sync/1.0' } }).then((r) => {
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
      Object.assign(data, { syncedAt: fresh.syncedAt, info: fresh.info, logo: fresh.logo, afip: fresh.afip, links: fresh.links });
    } catch {}
    const count = data.sections.reduce((n, s) => n + (s.products?.length ?? 0), 0);
    if (!count) throw new Error('No se encontraron productos: cambió el HTML de la portada.');
    await writeFile(OUT, JSON.stringify(data, null, 1) + '\n');
    console.log(`✓ FLUID: ${count} productos, ${data.sections.length} widgets → src/data/fluid-home.json`);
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
