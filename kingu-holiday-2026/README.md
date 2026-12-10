# Kingu — Edición Navidad 2026

Rediseño de la portada de Kingu (kingu.com.ar) con la dirección de arte de
`fluid-holiday-2026`: negro profundo, cromo y el rojo de la marca (`#ff2a14`).
Astro (HTML estático) + GSAP + Lenis. Cursor propio con estela celeste.

## Cómo funciona la compra (no cambia)

Kingu corre en **Tiendanube**. Carrito, checkout, medios de pago, cuotas y envíos
viven en kingu.com.ar. Cada botón **Comprar** lleva a la ficha real del producto.

## Datos reales, nunca inventados

`scripts/sync.mjs` lee la portada real de kingu.com.ar y genera `src/data/home.json`:
productos de "SUMMER 2026" y "RECIEN COCINADO" (precio, precio anterior, % OFF,
precio con transferencia, cuotas sin interés tal como se muestran, colores, talles y
todas las fotos), banners (carrusel, promocionales, categorías y "Ustedes"), el video
de YouTube de la home, los mensajes de la barra superior, los logos de medios de pago,
el logo, los links del menú y del pie.

- `npm run build` sincroniza y compila. Si la web no responde, usa el último snapshot.
- `npm run sync` sólo sincroniza.

## Demo

`netlify.toml` compila con `PUBLIC_DEMO=1`: la página queda no indexable y muestra un
aviso de que es un rediseño de prueba y que las compras se hacen en la tienda real.
