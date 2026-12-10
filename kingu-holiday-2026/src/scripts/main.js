/**
 * Interacciones y movimiento de FLUID Navidad 2026.
 * Todo lo funcional (menú, filtros, pestañas, selector del hero) funciona sin
 * animaciones; el movimiento se activa sólo si el usuario no pidió reducirlo.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// "any-": notebooks con pantalla táctil también tienen mouse/touchpad
const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
const isSmall = window.matchMedia('(max-width: 899px)').matches;

let lenis = null;

/* ---------- Fotos que no cargan: fondo tipográfico en lugar de un ícono roto ---------- */
function markMissing(img) {
  // Un logo de marca o una miniatura que falla sólo se oculta
  if (img.classList.contains('card__logo')) return (img.style.display = 'none');
  const thumb = img.closest('.card__thumb');
  if (thumb) return (thumb.style.display = 'none');
  const host = img.closest('.card__media, .cat, .campaign, .brandmark, .brands__item');
  if (host) host.classList.add('is-missing');
  img.style.visibility = 'hidden';
}
function initImageFallbacks() {
  document.addEventListener('error', (e) => e.target instanceof HTMLImageElement && markMissing(e.target), true);
  $$('img').forEach((img) => img.complete && img.naturalWidth === 0 && img.getAttribute('src') && markMissing(img));
}

/* ---------- Galería de cada tarjeta: todas las fotos del producto ---------- */
function initGalleries() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-photo]');
    if (!btn) return;
    const card = btn.closest('[data-card]');
    const main = card.querySelector('.card__img--main');
    card.classList.remove('has-alt', 'is-missing');
    card.querySelector('.card__media')?.classList.remove('is-missing');
    main.style.visibility = '';
    main.src = btn.dataset.photo;
    card.querySelectorAll('[data-photo]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
  });
}

/* ---------- Header: se oculta al bajar, vuelve al subir ---------- */
function initHeader() {
  const header = $('[data-header]');
  const dock = $('[data-dock]');
  let last = window.scrollY;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    const down = y > last && y > 240;
    header.classList.toggle('is-scrolled', y > 20);
    if (!document.body.classList.contains('menu-open')) header.classList.toggle('is-hidden', down);
    dock?.classList.toggle('is-hidden', down);
    last = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

/* ---------- Menú ---------- */
function initMenu() {
  const btn = $('[data-menu-btn]');
  const menu = $('[data-menu]');
  if (!btn || !menu) return;
  const set = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    $('[data-header]').classList.remove('is-hidden');
    if (open) {
      lenis?.stop();
      document.documentElement.style.overflow = 'hidden';
      setTimeout(() => $('a', menu)?.focus({ preventScroll: true }), 300);
    } else {
      lenis?.start();
      document.documentElement.style.overflow = '';
    }
  };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  $$('[data-menu-link]', menu).forEach((a) => a.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) {
      set(false);
      btn.focus();
    }
    if (e.key === 'Tab' && menu.classList.contains('is-open')) {
      const items = [btn, ...$$('a', menu)];
      const i = items.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        items.at(-1).focus();
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault();
        items[0].focus();
      }
    }
  });
}

/* ---------- Selector de producto del hero ---------- */
function initHeroPicker() {
  const data = JSON.parse($('#hero-data')?.textContent || '[]');
  const img = $('[data-hero-img]');
  const buttons = $$('[data-hero-pick]');
  if (!data.length || !img) return;
  const fields = {
    brand: $('[data-spot-brand]'),
    name: $('[data-spot-name]'),
    price: $('[data-spot-price]'),
    dues: $('[data-spot-dues]'),
    link: $('[data-spot-link]'),
  };
  let current = 0;
  const show = (i) => {
    if (i === current) return;
    current = i;
    const p = data[i];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
    fields.brand.textContent = p.brand;
    fields.name.textContent = p.name;
    fields.price.textContent = p.price;
    fields.dues.textContent = `${p.dues ?? ''}${p.ship ? ' · Envío gratis' : ''}`;
    fields.link.href = p.href;
    const swap = () => {
      img.src = p.image;
      img.alt = `${p.name} de ${p.brand}`;
      img.style.visibility = '';
      img.closest('.hero__product')?.classList.remove('is-missing');
      requestAnimationFrame(() => img.classList.remove('is-leaving'));
    };
    if (reduceMotion) return swap();
    img.classList.add('is-leaving');
    setTimeout(swap, 380);
  };
  buttons.forEach((b) => b.addEventListener('click', () => show(Number(b.dataset.heroPick))));
}

/* ---------- Pestañas de presupuesto (patrón ARIA tabs) ---------- */
function initTabs() {
  const tabs = $$('[data-tab]');
  const select = (tab, focus = false) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      if (on) gsap.set($$('[data-card]', panel), { clearProps: 'opacity,transform' });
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
}

/* ---------- Catálogo: filtros, orden y "ver más" ---------- */
function initCatalog() {
  const root = $('[data-catalog]');
  if (!root) return;
  const grid = $('[data-grid]', root);
  const cards = $$('[data-card]', grid);
  const original = [...cards];
  const status = $('[data-status]', root);
  const empty = $('[data-empty]', root);
  const more = $('[data-more]', root);
  const STEP = isSmall ? 8 : 12;
  let filter = 'all';
  let limit = STEP;

  const apply = () => {
    const visible = cards.filter((c) =>
      filter === 'all' ? true : filter === 'sale' ? c.dataset.sale === '1' : c.dataset.category === filter,
    );
    cards.forEach((c) => {
      const match = visible.includes(c);
      c.classList.toggle('is-filtered', !match);
      c.classList.toggle('is-capped', match && visible.indexOf(c) >= limit);
    });
    const shown = Math.min(visible.length, limit);
    status.textContent = `${shown} de ${visible.length} productos`;
    empty.hidden = visible.length > 0;
    more.hidden = visible.length <= limit;
    gsap.set(cards, { clearProps: 'opacity,transform' });
    ScrollTrigger.refresh();
  };

  $$('[data-filter]', root).forEach((b) =>
    b.addEventListener('click', () => {
      $$('[data-filter]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      filter = b.dataset.filter;
      limit = STEP;
      apply();
    }),
  );
  $('[data-sort]', root).addEventListener('change', (e) => {
    const v = e.target.value;
    const sorted =
      v === 'featured' ? original : [...cards].sort((a, z) => (Number(a.dataset.price) - Number(z.dataset.price)) * (v === 'asc' ? 1 : -1));
    cards.splice(0, cards.length, ...sorted);
    grid.append(...sorted);
    apply();
  });
  more.addEventListener('click', () => {
    const firstNew = cards.find((c) => c.classList.contains('is-capped'));
    limit += STEP;
    apply();
    $('.card__cta', firstNew ?? grid)?.focus({ preventScroll: true });
  });
  apply();
}

/* ---------- Anclas internas con scroll suave ---------- */
function initAnchors() {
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

/* ================= Movimiento ================= */

function initMotion() {
  // Scroll suave moderado (en touch se mantiene el scroll nativo)
  lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  // Intro cinematográfica
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .from('.hero__panel', { clipPath: 'inset(12% 8% 12% 8% round 28px)', duration: 1.4, ease: 'expo.inOut' })
    .to('.hero .line > span', { yPercent: 0, y: 0, duration: 1.2, stagger: 0.09 }, '-=0.55')
    .fromTo('.hero__product img', { opacity: 0, scale: 0.7, rotate: -28, y: 60 }, { opacity: 1, scale: 1, rotate: -12, y: 0, duration: 1.4, clearProps: 'transform' }, '-=1.0')
    .to('.hero__meta', { opacity: 1, duration: 0.8 }, '-=0.9')
    .fromTo('.hero__bottom > *', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.12 }, '-=0.9');
  gsap.set('.hero .line > span', { yPercent: 105 });

  // Títulos por líneas
  $$('[data-split]').forEach((el) => {
    const spans = $$('.line > span', el);
    gsap.fromTo(spans, { yPercent: 105 }, {
      yPercent: 0,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });

  // Aparición progresiva
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07 }),
  });
  const cards = $$('[data-card]');
  gsap.set(cards, { opacity: 0, y: 40 });
  ScrollTrigger.batch(cards, {
    start: 'top 92%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, clearProps: 'transform' }),
  });
  // Red de seguridad: nada queda invisible si el trigger no llegó a dispararse
  window.addEventListener('load', () => setTimeout(() => ScrollTrigger.refresh(), 200));

  // Parallax moderado (más liviano en celulares)
  const amount = isSmall ? 0.5 : 1;
  gsap.to('.hero__product', {
    yPercent: -14 * amount,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero__title', {
    yPercent: 10 * amount,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  $$('[data-parallax-img]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -6 * amount, scale: 1.12 }, {
      yPercent: 6 * amount,
      ease: 'none',
      scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  if (finePointer) initPointerEffects();
  initSnow();
}

/* Luz que sigue al puntero en las tarjetas + botones magnéticos */
function initPointerEffects() {
  document.addEventListener('pointermove', (e) => {
    const media = e.target.closest?.('.card__media');
    if (!media) return;
    const r = media.getBoundingClientRect();
    media.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    media.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });

  $$('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.18);
      yTo((e.clientY - r.top - r.height / 2) * 0.3);
    });
    el.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });

  // Inclinación sutil del producto del hero
  const panel = $('[data-hero-panel]');
  const product = $('.hero__product');
  if (panel && product) {
    const rx = gsap.quickTo(product, 'x', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(product, 'y', { duration: 0.9, ease: 'power3.out' });
    panel.addEventListener('pointermove', (e) => {
      const r = panel.getBoundingClientRect();
      rx(((e.clientX - r.left) / r.width - 0.5) * 24);
      ry(((e.clientY - r.top) / r.height - 0.5) * 18);
    });
  }
}

/* Cursor personalizado: punto celeste + anillo con inercia que crece en links
   y muestra "Ver" en productos. Funciona también con movimiento reducido
   (sin estela ni inercia). */
function initCursor() {
  const ring = $('[data-cursor-el]');
  const dot = $('[data-cursor-dot]');
  if (!ring || !dot) return;
  const lag = reduceMotion ? 0 : 0.35;
  const ringX = gsap.quickTo(ring, 'x', { duration: lag, ease: 'power3.out' });
  const ringY = gsap.quickTo(ring, 'y', { duration: lag, ease: 'power3.out' });
  const show = (on) => {
    [ring, dot].forEach((el) => el.classList.toggle('is-visible', on));
    // la flecha del sistema se oculta sólo cuando el cursor propio está visible
    document.documentElement.classList.toggle('has-cursor', on);
  };
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return show(false);
    show(true);
    gsap.set(dot, { x: e.clientX, y: e.clientY });
    ringX(e.clientX);
    ringY(e.clientY);
    const view = e.target.closest?.('[data-cursor="view"]');
    const link = !view && e.target.closest?.('a, button, select, label, [role="tab"]');
    ring.classList.toggle('is-view', Boolean(view));
    ring.classList.toggle('is-link', Boolean(link));
  }, { passive: true });
  document.addEventListener('pointerdown', () => ring.classList.add('is-down'));
  document.addEventListener('pointerup', () => ring.classList.remove('is-down'));
  document.documentElement.addEventListener('pointerleave', () => show(false));
}

/* Estela celeste: una cinta que sigue al mouse, se afina y se desvanece */
function initCursorTrail() {
  const canvas = document.createElement('canvas');
  canvas.className = 'cursor-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const LIFE = 700; // ms que dura cada punto de la estela
  let points = [];
  let raf = 0;

  const resize = () => {
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const draw = (now) => {
    points = points.filter((p) => now - p.t < LIFE);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (points.length > 1) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (b.start) continue; // corte entre trazos
        const life = 1 - (now - b.t) / LIFE; // 1 = recién dibujado
        const k = life * life;
        // halo
        ctx.strokeStyle = `rgba(53, 168, 224, ${0.22 * k})`;
        ctx.lineWidth = 22 * k + 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        // núcleo celeste FLUID (se lee sobre fondos claros y oscuros)
        ctx.strokeStyle = `rgba(28, 150, 214, ${0.95 * k})`;
        ctx.lineWidth = 7 * k + 0.6;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        // brillo blanco que recorre la estela
        const shimmer = 0.55 + 0.45 * Math.sin(now / 80 - i * 0.5);
        ctx.strokeStyle = `rgba(235, 248, 255, ${0.85 * k * shimmer})`;
        ctx.lineWidth = 2 * k + 0.3;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      // chispas sueltas en la cola
      for (const p of points) {
        if (!p.spark) continue;
        const k = 1 - (now - p.t) / LIFE;
        ctx.fillStyle = `rgba(53, 168, 224, ${k})`;
        ctx.beginPath();
        ctx.arc(p.x + p.dx * (1 - k) * 24, p.y + p.dy * (1 - k) * 24, 1.6 * k + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    raf = points.length ? requestAnimationFrame(draw) : 0; // se detiene cuando no hay movimiento
  };

  let newStroke = false;
  const add = (x, y, now) => {
    const ang = Math.random() * Math.PI * 2;
    const start = newStroke;
    newStroke = false;
    points.push({ x, y, t: now, start, spark: Math.random() < 0.12, dx: Math.cos(ang), dy: Math.sin(ang) });
  };
  const kick = () => {
    if (points.length > 120) points = points.slice(-120);
    if (!raf) raf = requestAnimationFrame(draw);
  };
  // Mouse, lápiz y touch (antes de que empiece el scroll)
  document.addEventListener('pointermove', (e) => {
    const now = performance.now();
    for (const ev of e.getCoalescedEvents?.() ?? [e]) add(ev.clientX, ev.clientY, now);
    kick();
  }, { passive: true });
  // En celulares: la estela sigue al dedo también mientras se scrollea
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!t) return;
    add(t.clientX, t.clientY, performance.now());
    kick();
  }, { passive: true });
  // Cada toque empieza un trazo nuevo (no se une con el anterior)
  document.addEventListener('touchstart', () => (newStroke = true), { passive: true });
}

/* Nieve muy sutil, sólo en el hero, pausada fuera de pantalla */
function initSnow() {
  const canvas = $('[data-snow]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const count = isSmall ? 28 : 70;
  let w = 0;
  let h = 0;
  let flakes = [];
  let running = false;
  let raf = 0;

  const resize = () => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const spawn = (y = Math.random() * h) => ({
    x: Math.random() * w,
    y,
    r: 0.6 + Math.random() * 1.8,
    vy: 0.25 + Math.random() * 0.6,
    vx: (Math.random() - 0.5) * 0.3,
    phase: Math.random() * Math.PI * 2,
    a: 0.35 + Math.random() * 0.5,
  });
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      f.phase += 0.01;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.25;
      if (f.y > h + 4) Object.assign(f, spawn(-4));
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.a})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(90,100,112,${f.a * 0.35})`;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    raf = requestAnimationFrame(tick);
  };
  resize();
  flakes = Array.from({ length: count }, () => spawn());
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !running) {
      running = true;
      tick();
    } else if (!entry.isIntersecting && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }).observe(canvas);
}

/* ---------- Arranque ---------- */
initImageFallbacks();
initGalleries();
initHeader();
initMenu();
initHeroPicker();
initTabs();
initCatalog();
initAnchors();
if (finePointer) initCursor();
// La estela funciona con mouse y con el dedo; se apaga con "reducir movimiento"
if (!reduceMotion) initCursorTrail();

if (!reduceMotion) {
  try {
    initMotion();
  } catch (err) {
    // Si algo del movimiento falla, el contenido queda visible igual
    document.documentElement.classList.remove('js');
    console.error(err);
  }
}
