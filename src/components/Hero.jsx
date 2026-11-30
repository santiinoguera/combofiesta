import collage from '../assets/img/hero-collage.webp'
import Logo from './Logo'
import { useRef } from 'react'
import { gsap, useGSAP, EASE_OUT } from '../lib/motion'
import { ArrowIcon, WhatsAppIcon, TruckIcon } from './Icons'
import { whatsappLink } from '../lib/whatsapp'
import { categories } from '../data/combos'
import { site } from '../data/site'

/* Texto circular giratorio */
function SpinBadge() {
  const text = `Envíos a domicilio · ${site.city} · `
  return (
    <div className="relative grid size-28 place-items-center rounded-full bg-rojo text-white shadow-lift sm:size-32">
      <svg viewBox="0 0 100 100" className="absolute inset-0 animate-spin-slow" aria-hidden="true">
        <defs>
          <path id="circle" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" />
        </defs>
        <text className="fill-white text-[10.5px] font-bold tracking-[0.18em] uppercase">
          <textPath href="#circle">{text + text}</textPath>
        </text>
      </svg>
      <TruckIcon className="size-9" />
    </div>
  )
}

/* Entrada del hero: una sola vez al cargar la página. */
function useHeroEntrance(scope) {
  useGSAP(
    () => {
      const q = gsap.utils.selector(scope)
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ defaults: { ease: EASE_OUT, duration: 0.7 } })
          .from(q('[data-hero="logo"]'), { y: -16, rotate: -8, scale: 0.92, opacity: 0 }, 0)
          .from(q('[data-hero="title"]'), { y: 32, opacity: 0 }, 0.08)
          .from(q('[data-hero="underline"]'), { strokeDashoffset: 1, duration: 0.6 }, 0.45)
          .from(q('[data-hero="copy"]'), { y: 20, opacity: 0 }, 0.2)
          .from(q('[data-hero="cta"] > *'), { y: 16, opacity: 0, stagger: 0.06 }, 0.3)
          .from(q('[data-hero="chips"] li'), { y: 10, opacity: 0, stagger: 0.04, duration: 0.5 }, 0.38)

        // El collage entra recién cuando su foto terminó de cargar (si no, aparecía de golpe después).
        const art = gsap
          .timeline({ paused: true, defaults: { ease: EASE_OUT } })
          .from(q('[data-hero="art"]'), { y: 40, scale: 0.96, opacity: 0, duration: 0.9 })
          .from(q('[data-hero="badge"]'), { scale: 0.7, rotate: -30, opacity: 0, duration: 0.6, ease: 'back.out(1.4)' }, 0.45)
        const img = q('[data-hero="art"] img')[0]
        const start = () => art.play()
        if (!img || img.complete) start()
        else {
          img.addEventListener('load', start, { once: true })
          img.addEventListener('error', start, { once: true })
        }
      })

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.from(q('[data-hero]:not([data-hero="underline"])'), { opacity: 0, duration: 0.4, ease: 'none' })
      })
    },
    { scope },
  )
}

export default function Hero() {
  const scope = useRef(null)
  useHeroEntrance(scope)
  return (
    <section ref={scope} id="inicio" aria-labelledby="hero-title" className="relative overflow-hidden bg-crema pt-[4.5rem]">
      <div aria-hidden="true" className="dots pointer-events-none absolute inset-0 text-navy/[0.05]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-8 pb-20 sm:px-6 sm:pt-12 lg:grid-cols-12 lg:gap-6 lg:px-8 lg:pt-10 lg:pb-24">
        {/* Marca + mensaje */}
        <div className="lg:col-span-6">
          <div data-hero="logo">
            <Logo className="h-36 w-auto -rotate-2 drop-shadow-[0_14px_20px_rgb(23_38_56/0.18)] sm:h-48 lg:h-56" />
          </div>

          <h1 id="hero-title" data-hero="title" className="display mt-8 text-[clamp(2.9rem,7.4vw,5.6rem)] !leading-[1.14] text-navy">
            Todo lo que buscás,{' '}
            <span className="relative inline-block text-rojo">
              en un solo lugar
              <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-1 left-0 h-[0.14em] w-full text-celeste">
                <path data-hero="underline" pathLength="1" strokeDasharray="1" d="M3 14 C 60 3, 120 3, 170 10 S 260 17, 297 6" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <p data-hero="copy" className="mt-7 max-w-xl text-lg leading-relaxed text-navy/75 sm:text-xl">
            Combos de hamburguesas, panchos y choris con pan y aderezos, snacks, congelados y frutas. Pedí por
            WhatsApp con envío a domicilio en {site.city}.
          </p>

          <div data-hero="cta" className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#catalogo" className="btn btn-navy group !py-4 text-base">
              Ver catálogo
              <ArrowIcon className="size-5 transition-transform group-hover:translate-x-1" />
            </a>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="btn btn-red !py-4 text-base">
              <WhatsAppIcon className="size-5" />
              Pedir ahora
            </a>
          </div>

          <ul data-hero="chips" className="mt-9 flex flex-wrap gap-2" aria-label="Categorías">
            {categories.map((c) => (
              <li key={c.id}>
                <a
                  href={`#cat-${c.id}`}
                  className="inline-block rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-navy/75 shadow-soft ring-1 ring-navy/5 transition-colors hover:bg-navy hover:text-white"
                >
                  {c.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Composición de productos */}
        <div className="relative lg:col-span-6">
          <div data-hero="art" className="relative mx-auto max-w-xl lg:max-w-none">
            <div aria-hidden="true" className="absolute inset-x-[4%] top-[6%] bottom-[2%] rotate-3 rounded-[2.5rem] bg-celeste">
              <div className="dots absolute inset-0 rounded-[2.5rem] text-white/35" />
            </div>
            <img
              src={collage}
              alt="Productos de Combo Fiesta: pan de hamburguesa, hamburguesas La Muñeca, salchichas Paladini, ketchup, mayonesa, snacks y congelados"
              width="1300"
              height="930"
              fetchPriority="high"
              decoding="async"
              className="relative w-full drop-shadow-[0_24px_30px_rgb(23_38_56/0.22)]"
            />
            <div data-hero="badge" className="absolute -top-6 -right-1 sm:-right-4">
              <SpinBadge />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
