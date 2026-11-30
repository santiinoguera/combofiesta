# FLUID — Edición Navidad 2026

Rediseño de la portada de FLUID (fluid.com.ar): negro profundo, cromo, hielo FLUID
(`#35a8e0`) y acentos rojos navideños. Astro (HTML estático, SEO) + GSAP + Lenis.

## Cómo funciona la compra (no cambia)

La tienda de FLUID corre en **DigitalSport** (`https://www.digitalsport.com.ar/fluid`).
Carrito, checkout, medios de pago, cuotas y envíos viven allí. Esta portada, igual que la
actual, lleva cada botón **Comprar** a la ficha real del producto en DigitalSport.

## Datos reales, nunca inventados

`scripts/sync-fluid.mjs` lee la portada real de fluid.com.ar y genera
`src/data/fluid-home.json` con productos, precios, precio anterior, % de descuento,
cuotas, envío gratis, etiquetas (Oferta, Sustentable, Últimas unidades, Black Friday),
fotos, banners y links, **tal cual** los publica FLUID.

- `npm run build` sincroniza y compila. Si fluid.com.ar no responde, usa el último snapshot.
- `npm run sync` sólo sincroniza (falla si no puede leer la web).
- Recomendado: un rebuild programado (por ejemplo, cada hora) para que los precios sigan a la tienda.

Las fotos se sirven desde el CDN de DigitalSport (las mismas que usa hoy la web).
Si una foto no carga, la tarjeta muestra la marca en tipografía, nunca un ícono roto.

## Curaduría editorial

En `src/data/catalog.js`: `heroProducts` (3 zapatillas del hero) y `christmasSelection`
(la selección navideña), por ID de producto. Si un producto deja de publicarse, se
reemplaza solo por otro publicado.

## Desarrollo

```bash
npm install
npm run dev
npm run build && npm run preview
```

Para que el sync use un proxy corporativo: `NODE_USE_ENV_PROXY=1 npm run sync`.
