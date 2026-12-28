import { useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { art } from '../art.js'
import { contact } from '../data.js'
import { setMotion } from '../motion.js'
import { goTo, gsap, reducedMotion } from '../scroll.js'
import { Slab } from '../ui.jsx'

// The monitor's glass as fractions of its 1920 × 804 picture.
const GLASS = { x0: 0.158, x1: 0.842, y0: 0.085, y1: 0.735 }

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const t = document.createElement('textarea')
    t.value = text
    t.setAttribute('readonly', '')
    t.style.cssText = 'position:fixed;top:0;opacity:0'
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

export default function Contact({ onReplay, canReplay }) {
  const root = useRef(null)
  const [copied, setCopied] = useState('')
  const timer = useRef(0)

  // the opening in reverse: from inside the bright screen, back out into the room
  useGSAP(
    () => {
      if (reducedMotion()) return
      const pin = root.current.querySelector('.end__pin')
      const mm = gsap.matchMedia()
      mm.add('(min-aspect-ratio: 13/10)', () => {
        const stage = pin.querySelector('.end__stage')
        const lid = () => pin.querySelector('.end__foot').offsetHeight
        const start = () => {
          const w = stage.offsetWidth * (GLASS.x1 - GLASS.x0)
          const h = stage.offsetHeight * (GLASS.y1 - GLASS.y0 - 0.06)
          return Math.max(pin.clientWidth / w, (pin.clientHeight - lid()) / h) * 1.03
        }
        // the glass sits above the middle of the picture; centre it in what the top bar leaves free
        const down = () => (pin.clientHeight + lid()) / 2 - (stage.offsetTop + stage.offsetHeight * ((GLASS.y0 + GLASS.y1) / 2))
        // the camera starts at the left end of the glass, where the words are, and backs out to the middle
        const aside = () => Math.max(0, (stage.offsetWidth * (GLASS.x1 - GLASS.x0 - 0.02) * start() - pin.clientWidth) / 2)
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } })
          .fromTo(stage, { scale: start, x: aside, y: down }, { scale: 1, x: 0, y: 0, duration: 1, ease: 'power2.inOut' }, 0)
          .fromTo('.end__fig', { xPercent: 74, yPercent: 62, scale: 1.7 }, { xPercent: 0, yPercent: 0, scale: 1, duration: 0.66, ease: 'power2.out' }, 0.32)
          .fromTo('.end .bar', { '--h': '0px' }, { '--h': () => `${pin.clientHeight * 0.0856}px`, duration: 0.5, ease: 'power2.inOut' }, 0.45)
          .fromTo('.end__foot', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.14 }, 0.86)
          .to({}, { duration: 0.06 })
      })
      gsap.from('.end__glass .slab', {
        yPercent: 120,
        duration: 0.9,
        ease: 'expo.out',
        scrollTrigger: { trigger: root.current, start: 'top 45%', toggleActions: 'play none none reverse' },
      })
    },
    { scope: root },
  )

  const copy = async () => {
    const ok = await copyText(contact.email)
    setCopied(ok ? 'Copied' : 'Press Ctrl+C')
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(''), 2200)
  }

  return (
    <section className="end" id="contact" ref={root} aria-labelledby="end-title">
      <div className="end__pin">
        <div className="end__stage">
          <div className="end__glass">
            <h2 id="end-title" className="end__title">
              <Slab>Contact</Slab>
            </h2>
            <a className="end__mail" href={`mailto:${contact.email}`}>
              {contact.email}
            </a>
            <div className="end__actions">
              <button className="btn" type="button" onClick={copy}>
                <span aria-live="polite">{copied || 'Copy email'}</span>
              </button>
              <a className="btn btn--red" href={contact.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </div>
            <p className="end__where">{contact.location}</p>
          </div>
          <img className="end__monitor" src={art('monitor')} alt="" width="1920" height="804" loading="lazy" />
          <img className="end__fig" src={art('figure')} alt="Drawing of Kabish from behind, wearing headphones, facing the screen" width="1300" height="1100" loading="lazy" />
        </div>
        <div className="bar bar--t" />
        <div className="bar bar--b" />
        <footer className="end__foot">
          <button type="button" onClick={() => goTo('#top')}>
            Back to top
          </button>
          {canReplay && (
            <button type="button" onClick={onReplay}>
              Replay intro
            </button>
          )}
          <button type="button" onClick={() => setMotion(reducedMotion())}>
            {reducedMotion() ? 'Turn motion on' : 'Turn motion off'}
          </button>
        </footer>
      </div>
    </section>
  )
}
