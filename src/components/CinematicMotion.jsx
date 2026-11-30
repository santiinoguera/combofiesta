import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/* Parte cada palabra de los textos (sin romper los <span> de color) en máscara + palabra. */
function splitWords(root) {
  if (root.dataset.split) return []
  root.dataset.split = '1'
  root.setAttribute('aria-label', root.textContent.trim().replace(/\s+/g, ' '))
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  const words = []
  nodes.forEach((node) => {
    if (node.parentElement.closest('svg')) return
    const frag = document.createDocumentFragment()
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return
      if (!part.trim()) return frag.appendChild(document.createTextNode(part))
      const mask = document.createElement('span')
      mask.className = 'cine-mask'
      mask.setAttribute('aria-hidden', 'true')
      const word = document.createElement('span')
      word.className = 'cine-word'
      word.textContent = part
      mask.appendChild(word)
      frag.appendChild(mask)
      words.push(word)
    })
    node.replaceWith(frag)
  })
  return words
}

export default function CinematicMotion() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return

    // 1) Scroll suave
    // Los paneles con scroll propio (carrito, detalle, menú) scrollean nativo.
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      prevent: (node) => !!node.closest?.('dialog, #menu-mobile'),
    })
    lenis.on('scroll', ScrollTrigger.update)
    // Cuando un panel bloquea el scroll de la página (body overflow hidden), Lenis se pausa.
    const lock = new MutationObserver(() => {
      if (document.body.style.overflow === 'hidden') lenis.stop()
      else lenis.start()
    })
    lock.observe(document.body, { attributes: true, attributeFilter: ['style'] })
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    const ctx = gsap.context(() => {
      // 2) Títulos de sección: palabra por palabra
      gsap.utils.toArray('main section:not(#inicio) h2.display').forEach((h2) => {
        const words = splitWords(h2)
        gsap.from(words, {
          yPercent: 110,
          duration: 0.9,
          ease: 'power4.out',
          stagger: 0.06,
          scrollTrigger: { trigger: h2, start: 'top 85%', once: true },
        })
      })

      // 3) Fotos del local: se revelan de abajo hacia arriba
      gsap.utils.toArray('#nosotros img, #local figure').forEach((el) => {
        const img = el.tagName === 'IMG' ? el : el.querySelector('img')
        gsap
          .timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
          .fromTo(el, { clipPath: 'inset(100% 0 0 0 round 12px)' }, { clipPath: 'inset(0% 0 0 0 round 12px)', duration: 1.1, ease: 'power4.out' })
          .from(img, { scale: 1.12, duration: 1.3, ease: 'power4.out' }, 0)
      })

      // 4) Parallax suave en el collage del inicio
      gsap.to('#inicio img[fetchpriority="high"]', {
        yPercent: -8,
        ease: 'none',
        scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: 1.2 },
      })
      gsap.to('#inicio [data-hero="art"] > div[aria-hidden="true"]', {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: '#inicio', start: 'top top', end: 'bottom top', scrub: 1.2 },
      })
    })

    // 5) Botones "magnéticos" (solo con mouse)
    const cleanups = []
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('main .btn').forEach((el) => {
        const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
        const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })
        const move = (e) => {
          const r = el.getBoundingClientRect()
          xTo((e.clientX - r.left - r.width / 2) * 0.2)
          yTo((e.clientY - r.top - r.height / 2) * 0.3)
        }
        const leave = () => (xTo(0), yTo(0))
        el.addEventListener('pointermove', move)
        el.addEventListener('pointerleave', leave)
        cleanups.push(() => (el.removeEventListener('pointermove', move), el.removeEventListener('pointerleave', leave)))
      })
    }

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      cleanups.forEach((f) => f())
      lock.disconnect()
      window.removeEventListener('load', refresh)
      ctx.revert()
      gsap.ticker.remove(raf)
      lenis.destroy()
    }
  }, [])
  return null
}
