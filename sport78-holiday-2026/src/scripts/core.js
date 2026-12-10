/**
 * Utilidades compartidas por los tres rediseños (FLUID, Sport 78, Kingu).
 * Lo funcional (filtros, pestañas, anclas) anda sin animaciones; el
 * movimiento se activa sólo si el usuario no pidió reducirlo.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// "any-": notebooks con pantalla táctil también tienen mouse/touchpad
export const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
export const isSmall = () => window.matchMedia('(max-width: 899px)').matches;

export let lenis = null;

/** Scroll suave (Lenis) conectado a ScrollTrigger. */
export function initSmoothScroll() {
  if (reduceMotion) return null;
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/** Una foto que no carga deja ver el fondo tipográfico del contenedor. */
export function initImageFallbacks(hostSelector = '[data-media]') {
  const mark = (img) => {
    if (img.hasAttribute('data-optional')) return (img.style.display = 'none');
    img.closest(hostSelector)?.classList.add('is-missing');
    img.style.visibility = 'hidden';
  };
  document.addEventListener('error', (e) => e.target instanceof HTMLImageElement && mark(e.target), true);
  $$('img').forEach((img) => img.complete && img.naturalWidth === 0 && img.getAttribute('src') && mark(img));
}

/** Anclas internas con scroll suave. */
export function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const target = document.querySelector(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: -16, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  });
}

/** Galería de cada tarjeta: los botones [data-photo] cambian la foto principal. */
export function initGalleries() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-photo]');
    if (!btn) return;
    const card = btn.closest('[data-card]');
    const main = card.querySelector('[data-main-img]');
    card.querySelector('[data-media]')?.classList.remove('is-missing');
    main.style.visibility = '';
    main.src = btn.dataset.photo;
    card.querySelectorAll('[data-photo]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  });
}

/** Pestañas accesibles (role="tab" + aria-controls). */
export function initTabs(root = document) {
  $$('[role="tablist"]', root).forEach((list) => {
    const tabs = $$('[role="tab"]', list);
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      ScrollTrigger.refresh();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) select(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
  });
}

/** Catálogo: filtros [data-filter], orden [data-sort] y "ver más" [data-more]. */
export function initCatalog(step = isSmall() ? 8 : 12) {
  const root = $('[data-catalog]');
  if (!root) return;
  const grid = $('[data-grid]', root);
  const cards = $$('[data-card]', grid);
  const original = [...cards];
  const status = $('[data-status]', root);
  const empty = $('[data-empty]', root);
  const more = $('[data-more]', root);
  let filter = 'all';
  let limit = step;
  const apply = () => {
    const visible = cards.filter((c) => (filter === 'all' ? true : filter === 'sale' ? c.dataset.sale === '1' : c.dataset.category === filter));
    cards.forEach((c) => {
      const match = visible.includes(c);
      c.hidden = !match || visible.indexOf(c) >= limit;
    });
    if (status) status.textContent = `${Math.min(visible.length, limit)} de ${visible.length} productos`;
    if (empty) empty.hidden = visible.length > 0;
    if (more) more.hidden = visible.length <= limit;
    ScrollTrigger.refresh();
  };
  $$('[data-filter]', root).forEach((b) =>
    b.addEventListener('click', () => {
      $$('[data-filter]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      filter = b.dataset.filter;
      limit = step;
      apply();
    }),
  );
  $('[data-sort]', root)?.addEventListener('change', (e) => {
    const v = e.target.value;
    const sorted = v === 'featured' ? original : [...cards].sort((a, z) => (Number(a.dataset.price) - Number(z.dataset.price)) * (v === 'asc' ? 1 : -1));
    cards.splice(0, cards.length, ...sorted);
    grid.append(...sorted);
    apply();
  });
  more?.addEventListener('click', () => {
    const firstNew = cards.find((c) => c.hidden && !c.matches('[data-filtered]'));
    limit += step;
    apply();
    firstNew?.querySelector('a')?.focus({ preventScroll: true });
  });
  apply();
}

/**
 * Cursor propio: un elemento [data-cursor] que sigue al mouse. Las zonas con
 * data-cursor-label="Texto" lo agrandan y muestran ese texto.
 */
export function initCursor() {
  const el = $('[data-cursor]');
  if (!el || !finePointer) return;
  const label = $('[data-cursor-text]', el);
  const x = gsap.quickTo(el, 'x', { duration: reduceMotion ? 0 : 0.28, ease: 'power3.out' });
  const y = gsap.quickTo(el, 'y', { duration: reduceMotion ? 0 : 0.28, ease: 'power3.out' });
  const show = (on) => {
    el.classList.toggle('is-visible', on);
    document.documentElement.classList.toggle('has-cursor', on);
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return show(false);
    show(true);
    x(e.clientX);
    y(e.clientY);
    const zone = e.target.closest?.('[data-cursor-label]');
    const link = !zone && e.target.closest?.('a, button, select, label, [role="tab"]');
    el.classList.toggle('is-label', Boolean(zone));
    el.classList.toggle('is-link', Boolean(link));
    if (label) label.textContent = zone ? zone.dataset.cursorLabel : '';
  }, { passive: true });
  document.addEventListener('pointerdown', () => el.classList.add('is-down'));
  document.addEventListener('pointerup', () => el.classList.remove('is-down'));
  document.documentElement.addEventListener('pointerleave', () => show(false));
}

/**
 * Estela del cursor dibujada en un canvas fijo. Tres estilos:
 *  - 'ribbon': cinta de agua (FLUID)
 *  - 'comet':  bengala con chispas (Sport 78)
 *  - 'spray':  aerosol con chorreado (Kingu)
 * Sigue al mouse, al lápiz y al dedo; se detiene cuando no hay movimiento.
 */
export function initTrail({ mode = 'ribbon', rgb = [53, 168, 224], core = rgb, life = 700 } = {}) {
  if (reduceMotion) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
  let points = [];
  let drops = [];
  let raf = 0;
  let newStroke = false;
  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const seg = (a, b, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  const draw = (now) => {
    points = points.filter((p) => now - p.t < life);
    drops = drops.filter((d) => now - d.t < d.life);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      if (b.start) continue;
      const k = (1 - (now - b.t) / life) ** 2;
      if (mode === 'ribbon') {
        seg(a, b, rgba(rgb, 0.22 * k), 22 * k + 2);
        seg(a, b, rgba(core, 0.95 * k), 7 * k + 0.6);
        const shimmer = 0.55 + 0.45 * Math.sin(now / 80 - i * 0.5);
        seg(a, b, `rgba(235, 248, 255, ${0.85 * k * shimmer})`, 2 * k + 0.3);
      } else if (mode === 'comet') {
        seg(a, b, rgba(rgb, 0.18 * k), 26 * k + 2);
        seg(a, b, rgba(core, 0.9 * k), 5 * k + 0.8);
        seg(a, b, `rgba(255, 245, 220, ${k})`, 1.6 * k + 0.2);
      }
    }
    // partículas: chispas (comet), gotas y chorreado (spray), burbujas (ribbon)
    for (const d of drops) {
      const t = (now - d.t) / d.life;
      const k = 1 - t;
      const x = d.x + d.vx * t * d.dist;
      const y = d.y + d.vy * t * d.dist + (d.gravity ?? 0) * t * t;
      ctx.fillStyle = d.color ? d.color(k) : rgba(rgb, k);
      ctx.beginPath();
      if (d.drip) {
        // chorreado: una gota que baja dejando su línea
        ctx.strokeStyle = rgba(rgb, 0.8 * k);
        ctx.lineWidth = d.r;
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(d.x, y, d.r * 0.9, 0, Math.PI * 2);
      } else {
        ctx.arc(x, y, Math.max(0.2, d.r * (mode === 'spray' ? 1 : k)), 0, Math.PI * 2);
      }
      ctx.fill();
    }
    raf = points.length || drops.length ? requestAnimationFrame(draw) : 0;
  };

  const add = (x, y, now) => {
    const prev = points.at(-1);
    const start = newStroke;
    newStroke = false;
    points.push({ x, y, t: now, start });
    const speed = prev && !start ? Math.hypot(x - prev.x, y - prev.y) : 0;
    if (mode === 'ribbon' && Math.random() < 0.1) {
      const ang = Math.random() * Math.PI * 2;
      drops.push({ x, y, t: now, life, vx: Math.cos(ang), vy: Math.sin(ang) - 0.6, dist: 26, r: 2.2 });
    } else if (mode === 'comet') {
      for (let n = 0; n < 2; n++) {
        if (Math.random() > 0.35) continue;
        const ang = Math.random() * Math.PI * 2;
        drops.push({ x, y, t: now, life: life * 0.9, vx: Math.cos(ang), vy: Math.sin(ang), dist: 20 + Math.random() * 30, gravity: 30, r: 1.8, color: (k) => `rgba(255, ${170 + 60 * k | 0}, 80, ${k})` });
      }
    } else if (mode === 'spray') {
      // nube de puntitos alrededor del cursor; más densa cuanto más lento
      const count = Math.max(3, 9 - speed / 6);
      for (let n = 0; n < count; n++) {
        const r = Math.random() ** 1.6 * 14;
        const ang = Math.random() * Math.PI * 2;
        drops.push({ x: x + Math.cos(ang) * r, y: y + Math.sin(ang) * r, t: now, life: life * (0.8 + Math.random() * 0.6), vx: 0, vy: 0, dist: 0, r: Math.random() * 1.8 + 0.5, color: (k) => rgba(rgb, 0.85 * k) });
      }
      if (speed < 4 && Math.random() < 0.05) drops.push({ x, y, t: now, life: life * 2.2, vx: 0, vy: 0, dist: 0, gravity: 46 + Math.random() * 40, r: 2.2, drip: true });
    }
  };
  const kick = () => {
    if (points.length > 120) points = points.slice(-120);
    if (drops.length > 900) drops = drops.slice(-900);
    if (!raf) raf = requestAnimationFrame(draw);
  };
  document.addEventListener('pointermove', (e) => {
    const now = performance.now();
    for (const ev of e.getCoalescedEvents?.() ?? [e]) add(ev.clientX, ev.clientY, now);
    kick();
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!t) return;
    add(t.clientX, t.clientY, performance.now());
    kick();
  }, { passive: true });
  document.addEventListener('touchstart', () => (newStroke = true), { passive: true });
}

/** Revela elementos [data-reveal] al entrar en pantalla. */
export function initReveals(selector = '[data-reveal]', from = { y: 40, opacity: 0 }) {
  if (reduceMotion) return;
  $$(selector).forEach((el) => gsap.set(el, from));
  ScrollTrigger.batch(selector, {
    start: 'top 90%',
    once: true,
    onEnter: (els) => gsap.to(els, { y: 0, x: 0, opacity: 1, rotate: (i, el) => el.dataset.rotate ?? 0, scale: 1, duration: 1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });
}
