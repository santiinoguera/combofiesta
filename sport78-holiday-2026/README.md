# Sport 78 — Edición Navidad 2026

Rediseño de la portada de Sport 78 (sport78.com) con la misma dirección de arte que
`fluid-holiday-2026`: negro profundo, cromo, el naranja de la marca (`#ed6406`) y
acentos rojos navideños. Astro (HTML estático) + GSAP + Lenis. Cursor propio con estela celeste.

## Cómo funciona la compra (no cambia)

La tienda de Sport 78 corre en **DigitalSport** (`https://www.digitalsport.com.ar/sport78`).
Carrito, checkout, medios de pago, cuotas y envíos viven allí. Cada botón **Comprar**
lleva a la ficha real del producto.

## Datos reales, nunca inventados

`scripts/sync.mjs` lee la portada real de sport78.com y genera `src/data/home.json`
con productos, precios, precio anterior, % de descuento, cuotas, envío gratis, fotos,
banners, logos de marca y links, tal cual los publica Sport 78.

- `npm run build` sincroniza y compila. Si la web no responde, usa el último snapshot.
- `npm run sync` sólo sincroniza.

## Qué se adaptó de FLUID

- Textos y colores de marca: objeto `brand` en `src/data/catalog.js`.
- Tipos de producto y filtros deportivos (zapatillas, botines, indumentaria, accesorios).
- Las disciplinas del slider de la web (sin texto alternativo) toman el nombre de su link.

## Demo

`netlify.toml` compila con `PUBLIC_DEMO=1`: la página queda no indexable y muestra un
aviso de que es un rediseño de prueba y que las compras se hacen en la tienda real.
