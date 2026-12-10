/**
 * Kingu — Studios zine. Tapa con letra gótica, texto que se "descifra",
 * cintas cruzadas, polaroids que se arrastran sobre la mesa, tira de
 * contactos arrastrable, video que carga al tocar y estela de aerosol rojo.
 */
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import {
  $, $$, gsap, ScrollTrigger, reduceMotion, finePointer,
  initSmoothScroll, initImageFallbacks, initAnchors, initCatalog, initCursor, initTrail, initReveals,
} from './core.js';

gsap.registerPlugin(Draggable, InertiaPlugin);

function initLogo() {
  const img = $('.mast__logo img');
  if (!img) return;
  const fail = () => img.closest('.mast__logo').classList.add('is-missing');
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener('error', fail);
}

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

/* Texto que se arma letra por letra, como un recorte de fotocopia */
function scramble(el) {
  const final = el.dataset.scramble;
  const glyphs = '✶†#%&KINGU/*+=?§';
  const total = 34;
  let frame = 0;
  const tick = () => {
    frame++;
    el.textContent = [...final].map((c, i) =>
      c === ' ' || i < (frame / total) * final.length ? c : glyphs[(Math.random() * glyphs.length) | 0]).join('');
    if (frame < total) requestAnimationFrame(tick);
    else el.textContent = final;
  };
  tick();
}

function initCover() {
  if (reduceMotion) return;
  const sub = $('[data-scramble]');
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from('[data-anim="mark"]', { yPercent: 40, opacity: 0, filter: 'blur(14px)', duration: 1.4 })
    .add(() => sub && scramble(sub), 0.5)
    .from('[data-anim="sticker"]', { scale: 0, rotate: -120, duration: 1, ease: 'back.out(2)' }, 0.8)
    .from('[data-anim="print"]', { y: 160, rotate: 25, opacity: 0, stagger: 0.12, duration: 1.1 }, 0.9);
  const st = { trigger: '.cover', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('[data-parallax]', { yPercent: -12, ease: 'none', scrollTrigger: st });
  gsap.to('.cover__mark', { xPercent: -6, ease: 'none', scrollTrigger: { ...st } });
}

/* Cintas: marquesinas que aceleran con la velocidad del scroll */
function initTapes() {
  if (reduceMotion) return;
  const tweens = $$('[data-marquee]').map((track) => {
    const rev = track.hasAttribute('data-reverse');
    return gsap.fromTo(track, { xPercent: rev ? -50 : 0 }, { xPercent: rev ? 0 : -50, duration: 38, ease: 'none', repeat: -1 });
  });
  ScrollTrigger.create({
    onUpdate: (self) => {
      const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 400, 5);
      tweens.forEach((t) => gsap.timeline({ overwrite: true })
        .to(t, { timeScale: boost, duration: 0.3 })
        .to(t, { timeScale: 1, duration: 1.2 }));
    },
  });
}

/* Polaroids: en escritorio se arrastran libremente sobre la mesa */
function initTable() {
  const table = $('[data-table]');
  if (!table) return;
  const polas = $$('[data-pola]', table);
  const desk = window.matchMedia('(any-pointer: fine) and (min-width: 1000px)');
  let drags = [];
  let z = 10;
  const setup = () => {
    drags.forEach((d) => d.kill());
    drags = [];
    gsap.set(polas, { clearProps: 'x,y,zIndex' });
    if (!desk.matches) return;
    drags = polas.map((el) => Draggable.create(el, {
      bounds: table,
      inertia: !reduceMotion,
      minimumMovement: 6,
      onPress() { el.style.zIndex = ++z; },
      onDragStart() { el.classList.add('is-dragging'); },
      onRelease() { el.classList.remove('is-dragging'); },
    })[0]);
  };
  setup();
  desk.addEventListener('change', setup);
  if (!reduceMotion && desk.matches) {
    gsap.from(polas, {
      y: -260, opacity: 0, rotate: () => gsap.utils.random(-40, 40), stagger: 0.07, duration: 1.1, ease: 'expo.out', clearProps: 'rotate,opacity',
      scrollTrigger: { trigger: table, start: 'top 75%', once: true },
    });
  }
}

/* Tira de contactos: se arrastra con inercia */
function initStrip() {
  const strip = $('[data-strip]');
  const view = $('[data-strip-viewport]');
  if (!strip || !view) return;
  const bounds = () => ({ minX: Math.min(0, view.clientWidth - strip.scrollWidth), maxX: 0 });
  const [d] = Draggable.create(strip, { type: 'x', bounds: bounds(), inertia: !reduceMotion, edgeResistance: 0.85, allowNativeTouchScrolling: true });
  addEventListener('resize', () => d.applyBounds(bounds()));
  if (!reduceMotion) {
    gsap.fromTo(strip, { x: 0 }, { x: -120, ease: 'none', scrollTrigger: { trigger: view, start: 'top bottom', end: 'bottom top', scrub: 1, onUpdate: () => d.update() } });
  }
}

/* Video de YouTube: se carga recién cuando se toca */
function initVideo() {
  const btn = $('[data-yt]');
  btn?.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0`;
    f.title = 'Video de Kingu';
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    btn.replaceChildren(f);
    btn.removeAttribute('data-cursor-label');
  }, { once: true });
}

/* Afiches: el número salta al pasar */
function initPosters() {
  if (reduceMotion || !finePointer) return;
  $$('.poster a').forEach((a) => a.addEventListener('pointerenter', () =>
    gsap.fromTo($('.poster__n', a), { rotate: -30, scale: 1.4 }, { rotate: 0, scale: 1, duration: 0.6, ease: 'back.out(3)' })));
}

initSmoothScroll();
initImageFallbacks();
initLogo();
initNav();
initAnchors();
initCover();
initTapes();
initTable();
initStrip();
initVideo();
initPosters();
initCatalog();
initReveals('[data-reveal]', { y: 50, opacity: 0 });
initCursor();
initTrail({ mode: 'spray', rgb: [255, 42, 20], core: [255, 120, 100], life: 900 });
