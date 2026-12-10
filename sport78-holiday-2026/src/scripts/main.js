/**
 * Sport 78 — Matchday. Marcador LED con cuenta regresiva a Navidad,
 * formación titular interactiva, figuritas holográficas y estela de bengala.
 */
import {
  $, $$, gsap, ScrollTrigger, reduceMotion, finePointer,
  initSmoothScroll, initImageFallbacks, initAnchors, initGalleries, initTabs, initCatalog, initCursor, initTrail, initReveals,
} from './core.js';

function initLogo() {
  const img = $('.top__logo img');
  if (!img) return;
  const fail = () => img.closest('.top__logo').classList.add('is-missing');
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

/* Marcador: cuenta regresiva a la Navidad (25/12/2026, hora argentina) */
function initScoreboard() {
  const out = $('[data-countdown]');
  const target = new Date('2026-12-25T00:00:00-03:00').getTime();
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const ms = target - Date.now();
    if (ms <= 0) {
      out.textContent = '¡FELIZ NAVIDAD!';
      out.previousElementSibling.hidden = true;
      return;
    }
    const s = Math.floor(ms / 1000);
    out.textContent = `${Math.floor(s / 86400)}D ${pad(Math.floor(s / 3600) % 24)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
  };
  tick();
  setInterval(tick, 1000);
  // mensajes del cartel
  const msg = $('[data-board-msg]');
  const lines = ['EDICIÓN NAVIDAD 2026', 'RUNNING · FÚTBOL · BÁSQUET', 'RUGBY · TENIS · NATACIÓN', 'LA FORMACIÓN TITULAR ↓'];
  let i = 0;
  setInterval(() => {
    i = (i + 1) % lines.length;
    if (reduceMotion) return (msg.textContent = lines[i]);
    gsap.to(msg, { yPercent: -110, duration: 0.25, ease: 'power2.in', onComplete: () => {
      msg.textContent = lines[i];
      gsap.fromTo(msg, { yPercent: 110 }, { yPercent: 0, duration: 0.35, ease: 'power3.out' });
    } });
  }, 3200);
}

/* Hero: los suplentes cambian al jugador del partido */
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
      }, reduceMotion ? 0 : 350);
      set('[data-spot-brand]', p.brand);
      set('[data-spot-name]', p.name);
      set('[data-spot-price]', p.price);
      set('[data-spot-dues]', `${p.dues ?? ''}${p.ship ? ' · Envío gratis' : ''}`);
      $('[data-spot-link]').href = p.href;
    }),
  );
}

/* Formación: cada jugador abre su ficha */
function initLineup() {
  const data = JSON.parse($('#lineup-data').textContent);
  const ficha = $('[data-ficha]');
  const f = (k) => $(`[data-f-${k}]`, ficha);
  const players = $$('[data-player]');
  const show = (btn) => {
    const p = data[Number(btn.dataset.player)];
    players.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    f('num').textContent = p.number;
    f('pos').textContent = p.position;
    f('brand').textContent = p.brand;
    f('name').textContent = p.name;
    f('price').textContent = p.price;
    f('old').textContent = p.old ?? '';
    f('dues').textContent = `${p.dues ?? ''}${p.ship ? ' · Envío gratis' : ''}`;
    f('link').href = p.href;
    const img = f('img');
    img.closest('[data-media]').classList.remove('is-missing');
    img.style.visibility = '';
    img.src = p.image;
    if (!reduceMotion) gsap.fromTo(ficha, { x: 16, opacity: 0.4 }, { x: 0, opacity: 1, duration: 0.45, ease: 'power3.out' });
  };
  players.forEach((b) => b.addEventListener('click', () => show(b)));
  if (reduceMotion) return;
  // los jugadores salen a la cancha al aparecer la sección
  gsap.from(players, {
    scale: 0, opacity: 0, duration: 0.7, ease: 'back.out(1.8)', stagger: { each: 0.06, from: 'start' },
    scrollTrigger: { trigger: '.pitch', start: 'top 75%', once: true },
  });
}

/* Figuritas: brillo holográfico y leve giro 3D según el puntero */
function initHolo() {
  if (!finePointer || reduceMotion) return;
  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('[data-holo]');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--mx', `${x * 100}%`);
    card.style.setProperty('--my', `${y * 100}%`);
    card.firstElementChild.style.transform = `perspective(700px) rotateY(${(x - 0.5) * 12}deg) rotateX(${(0.5 - y) * 12}deg)`;
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest?.('[data-holo]');
    if (card && !card.contains(e.relatedTarget)) card.firstElementChild.style.transform = '';
  });
}

function initIntro() {
  if (reduceMotion) return;
  // reflectores que se encienden y el marcador que parpadea al prender
  gsap.from('.stadium__lights i', { opacity: 0, duration: 1.2, stagger: 0.25, ease: 'power2.out' });
  gsap.fromTo('[data-board]', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'steps(6)', delay: 0.3 });
  gsap.from('.stadium__title .line', { yPercent: 100, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.12, delay: 0.45 });
  gsap.from('[data-star]', { x: '-60vw', rotate: -720, duration: 1.6, ease: 'expo.out', delay: 0.6 });
  gsap.from('.mvp', { y: 60, opacity: 0, duration: 1, ease: 'expo.out', delay: 0.9 });
  gsap.to('.stadium__title', { yPercent: -30, ease: 'none', scrollTrigger: { trigger: '.stadium', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('[data-star] img', { rotate: 20, ease: 'none', scrollTrigger: { trigger: '.stadium', start: 'top top', end: 'bottom top', scrub: true } });
  // las figuritas del álbum se pegan con un pequeño golpe
  $$('.sticker').forEach((s, i) => (s.dataset.rotate = [-2, 1.5, -1, 2, 0.5, -1.5][i % 6]));
}

initLogo();
initImageFallbacks();
initGalleries();
initNav();
initScoreboard();
initHeroPicker();
initLineup();
initTabs();
initCatalog();
initAnchors();
initHolo();
initCursor();
initTrail({ mode: 'comet', rgb: [255, 122, 26], core: [255, 150, 60], life: 650 });
initSmoothScroll();
initIntro();
initReveals('[data-reveal]:not(.sticker)');
initReveals('.sticker', { y: 80, opacity: 0, rotate: 8, scale: 1.15 });
addEventListener('load', () => ScrollTrigger.refresh());
