import { gsap } from 'gsap'
import { CustomEase } from 'gsap/CustomEase'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(CustomEase, useGSAP)

/* Curvas compartidas: ease-out fuerte para entradas, ease-in-out para movimiento en pantalla. */
export const EASE_OUT = CustomEase.create('ui-out', '0.23,1,0.32,1')
export const EASE_IN_OUT = CustomEase.create('ui-in-out', '0.77,0,0.175,1')

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * "Vuela" una copia de la foto del producto hasta el botón del carrito.
 * Solo es decorativo: el producto ya se agregó antes de llamar a esto.
 */
export function flyToCart(sourceEl) {
  // Dentro de un <dialog> (detalle del producto) el carrito queda tapado: no hay vuelo.
  if (!sourceEl || prefersReducedMotion() || sourceEl.closest('dialog')) return
  const target = document.querySelector('[data-cart-target]')
  const img = sourceEl.closest('article')?.querySelector('img:not([aria-hidden="true"])')
  if (!target || !img) return

  const to = target.getBoundingClientRect()
  let from = img.getBoundingClientRect()
  // Si la foto quedó fuera de pantalla (tarjeta larga), sale desde el botón.
  if (from.bottom < 0 || from.top > window.innerHeight) from = sourceEl.getBoundingClientRect()
  if (!from.width || !to.width) return

  const size = Math.min(from.width, from.height, 140)
  const ghost = img.cloneNode()
  ghost.removeAttribute('loading')
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left + from.width / 2 - size / 2}px`,
    top: `${from.top + from.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    objectFit: 'contain',
    zIndex: 70,
    pointerEvents: 'none',
    margin: 0,
    transform: 'none',
    filter: 'none',
  })
  ghost.setAttribute('aria-hidden', 'true')
  ghost.alt = ''
  document.body.appendChild(ghost)

  const dx = to.left + to.width / 2 - (from.left + from.width / 2)
  const dy = to.top + to.height / 2 - (from.top + from.height / 2)
  const end = 24 / size

  gsap
    .timeline({ onComplete: () => ghost.remove() })
    .to(ghost, { x: dx, duration: 0.55, ease: EASE_IN_OUT }, 0)
    .to(ghost, { y: dy, duration: 0.55, ease: 'power2.in' }, 0)
    .to(ghost, { scale: end, duration: 0.55, ease: EASE_OUT }, 0)
    .to(ghost, { opacity: 0, duration: 0.15, ease: 'none' }, 0.42)
}

export { gsap, useGSAP }
