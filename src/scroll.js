import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { reducedMotion } from './motion.js'

gsap.registerPlugin(ScrollTrigger)

let lenis = null

export function startScroll() {
  if (lenis || reducedMotion()) return () => {}
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: false })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

// Holds the page still while the film plays or the menu is open.
const holds = new Set()
export function hold(reason, on) {
  if (on) holds.add(reason)
  else holds.delete(reason)
  const stop = holds.size > 0
  document.documentElement.classList.toggle('is-held', stop)
  if (stop) lenis?.stop()
  else lenis?.start()
}

export function goTo(target, { instant = false } = {}) {
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return
  // a pinned scene opens on black, so land where it is composed: --land (in its styles) screens further in
  const into = reducedMotion() ? 0 : (parseFloat(getComputedStyle(el).getPropertyValue('--land')) || 0) * window.innerHeight
  const y = target === '#top' ? 0 : el.getBoundingClientRect().top + window.scrollY + into
  if (lenis && !instant) lenis.scrollTo(y, { duration: 1.5, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), force: true })
  else window.scrollTo({ top: y, behavior: 'auto' })
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

export { gsap, ScrollTrigger, reducedMotion }
