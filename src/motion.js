// Follows the system's reduced-motion setting until the visitor chooses for themselves.
const KEY = 'kabish-motion'
const system = window.matchMedia('(prefers-reduced-motion: reduce)')

const stored = () => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export const reducedMotion = () => (stored() ? stored() === 'off' : system.matches)

export function setMotion(on) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    // private mode: the choice lasts for this page only
  }
  // every scene is built for one mode, so start the page again from the top
  window.history.replaceState(null, '', window.location.pathname)
  window.history.scrollRestoration = 'manual'
  window.scrollTo(0, 0)
  window.location.reload()
}

document.documentElement.dataset.motion = reducedMotion() ? 'off' : 'on'
