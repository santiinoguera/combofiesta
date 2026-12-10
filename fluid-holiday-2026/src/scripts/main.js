/**
 * FLUID — Navidad en verano. Movimiento propio: logo líquido, producto que
 * flota en las olas, riel horizontal de regalos, fotos que ondulan y lista de
 * categorías con imagen que sigue al mouse. Estela: cinta de agua celeste.
 */
import {
  $, $$, gsap, ScrollTrigger, reduceMotion, finePointer,
  initSmoothScroll, initImageFallbacks, initAnchors, initGalleries, initTabs, initCatalog, initCursor, initTrail, initReveals,
} from './core.js';

/* Logo: si no carga, queda el nombre en tipografía */
function initLogo() {
  const img = $('.nav__logo img');
  if (!img) return;
  const fail = () => img.closest('.nav__logo').classList.add('is-missing');
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener('error', fail);
}

/* Barra flotante: se esconde al bajar y vuelve al subir */
function initNav() {
  const nav = $('[data-nav]');
  const dock = $('[data-dock]');
  let last = scrollY;
  addEventListener('scroll', () => {
    const down = scrollY > last && scrollY > 300;
    nav.classList.toggle('is-hidden', down);
    dock?.classList.toggle('is-hidden', down);
    last = scrollY;
  }, { passive: true });
}

/* Producto del hero: las boyas cambian el producto que flota */
function initHeroPicker() {
  const data = JSON.parse($('#hero-data').textContent);
  const img = $('[data-hero-img]');
  const set = (sel, v) => ($(sel).textContent = v);
  $$('[data-hero-pick]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const p = data[Number(btn.dataset.heroPick)];
      $$('[data-hero-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      img.classList.add('is-leaving');
      setTimeout(() => {
        img.src = p.image;
        img.alt = `${p.name} de ${p.brand}`;
        img.classList.remove('is-leaving');
      }, reduceMotion ? 0 : 380);
      set('[data-spot-brand]', p.brand);
      set('[data-spot-name]', p.name);
      set('[data-spot-price]', p.price);
      set('[data-spot-dues]', `${p.dues ?? ''}${p.ship ? ' · Envío gratis' : ''}`);
      $('[data-spot-link]').href = p.href;
    }),
  );
}

/* Selección: en escritorio el scroll vertical desliza el riel horizontal */
function initRail() {
  const track = $('[data-sel-track]');
  if (!track || reduceMotion) return;
  gsap.matchMedia().add('(min-width: 900px)', () => {
    const distance = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: { trigger: '[data-sel]', pin: '[data-sel-pin]', start: 'top top', end: () => `+=${distance()}`, scrub: 0.8, invalidateOnRefresh: true },
    });
    // cada tabla se balancea como sobre el agua mientras pasa
    $$('.pc--board', track).forEach((card, i) =>
      gsap.fromTo(card, { rotate: i % 2 ? 3 : -3, y: i % 2 ? 24 : -10 }, {
        rotate: i % 2 ? -2 : 2, y: i % 2 ? -10 : 20, ease: 'sine.inOut',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      }),
    );
    return () => tween.kill();
  });
}

/* Categorías: la foto de la categoría sigue al mouse */
function initCatsPeek() {
  const peek = $('[data-cats-peek]');
  if (!peek || !finePointer) return;
  const img = $('img', peek);
  const x = gsap.quickTo(peek, 'x', { duration: 0.5, ease: 'power3.out' });
  const y = gsap.quickTo(peek, 'y', { duration: 0.5, ease: 'power3.out' });
  $$('[data-cat-img]').forEach((a) => {
    a.addEventListener('pointerenter', () => {
      if (!a.dataset.catImg) return;
      img.src = a.dataset.catImg;
      peek.classList.add('is-on');
    });
    a.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
  });
  addEventListener('pointermove', (e) => {
    x(e.clientX + 24);
    y(e.clientY - 90);
  }, { passive: true });
}

/* Ondas en la foto al pasar el mouse (filtro SVG compartido, uno por vez) */
function initRipple() {
  const map = $('[data-ripple-map]');
  if (!map || !finePointer || reduceMotion) return;
  let current = null;
  const state = { v: 0 };
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-ripple]');
    if (!el || el === current) return;
    current?.classList.remove('is-rippling');
    current = el;
    el.classList.add('is-rippling');
    gsap.fromTo(state, { v: 26 }, {
      v: 0, duration: 1.4, ease: 'power2.out', overwrite: true,
      onUpdate: () => map.setAttribute('scale', state.v.toFixed(1)),
      onComplete: () => {
        el.classList.remove('is-rippling');
        if (current === el) current = null;
      },
    });
  });
}

/* Entrada del hero */
function initIntro() {
  if (reduceMotion) {
    // el agua del logo y del pie queda quieta
    $$('[data-anim]').forEach((a) => a.remove());
    return;
  }
  gsap.from('.hero__sun', { scale: 0.6, opacity: 0, y: 120, duration: 1.8, ease: 'expo.out' });
  gsap.from('[data-hero-in]', { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.1, delay: 0.15 });
  gsap.from('[data-hero-float]', { y: 200, opacity: 0, duration: 1.6, ease: 'expo.out', delay: 0.4 });
  // el sol se hunde y el logo crece al scrollear
  gsap.to('.hero__sun', { yPercent: 35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__word', { scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
}

initLogo();
initImageFallbacks();
initGalleries();
initNav();
initHeroPicker();
initTabs();
initCatalog();
initAnchors();
initCursor();
initTrail({ mode: 'ribbon', rgb: [53, 168, 224], core: [28, 150, 214] });
initSmoothScroll();
initIntro();
initRail();
initCatsPeek();
initRipple();
initReveals('[data-reveal]');
initReveals('.post', { y: 60, opacity: 0, rotate: 0 });
addEventListener('load', () => ScrollTrigger.refresh());
