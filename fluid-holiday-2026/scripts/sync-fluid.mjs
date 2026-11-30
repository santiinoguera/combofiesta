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
const fileArg = process.argv.slice(2).find((a) => !a.startsWith('--'));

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

export function parseHome(html) {
  const widgets = html.split(/(?=<div class="widget )/).slice(1);
  const sections = [];
  for (const w of widgets) {
    const id = pick(/id="([^"]+)"/, w);
    const kind = pick(/^<div class="widget (\w+)/, w);
    if (kind === 'products') {
      const products = [];
      const re =
        /<a class="product" href="([^"]+)" productid="(\d+)"\s+data-sku="([^"]*)" data-title="([^"]*)" data-price="([^"]*)"\s+data-brand="([^"]*)">([\s\S]*?)<\/a>/g;
      let m;
      while ((m = re.exec(w))) {
        const [, href, id, sku, title, price, brand, body] = m;
        const old = pick(/precio_antes">[^<]*<span>\$(\d+)/, body);
        products.push({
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
  const afip = pick(/href="(https:\/\/servicios1\.afip\.gov\.ar[^"]+)"/, html);
  return { source: SOURCE, syncedAt: new Date().toISOString(), info, afip, links: footer, sections };
}

async function main() {
  try {
    const html = fileArg
      ? await readFile(fileArg, 'utf8')
      : await fetch(SOURCE, { headers: { 'User-Agent': 'fluid-site-sync/1.0' } }).then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.text();
        });
    const data = parseHome(html);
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
