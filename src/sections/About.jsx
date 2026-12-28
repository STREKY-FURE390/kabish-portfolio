import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { art } from '../art.js'
import { about } from '../data.js'
import { gsap, reducedMotion, ScrollTrigger } from '../scroll.js'
import { inOut, lerp, span } from '../intro/ease.js'
import { Cap, Slab } from '../ui.jsx'

// Where the close-up of the eyes sits inside the full drawing, and the point between the eyes
// (fractions of the drawing's width and height).
const EYES = { x: 0.2849, y: 0.2298, w: 0.7151, h: 0.1579 }
const LOOK = { x: 0.705, y: 0.3114 }
const RATIO = 1300 / 2110

// The corridor: each wall is a poster, type on the near half and a panel from the film on the far half.
const HALL = [
  { side: 'l', at: 0, tone: 'red', img: 'p4-m' },
  { side: 'r', at: 0, tone: 'black', img: 'p2-m' },
  { side: 'l', at: 1, tone: 'black', img: null },
  { side: 'r', at: 1, tone: 'red', img: 'clack' },
  { side: 'l', at: 2, tone: 'red', img: 'zap' },
  { side: 'r', at: 2, tone: 'black', img: 'ship' },
]

// Sets each wall's words as large as its panel allows.
function setWalls(root) {
  root.querySelectorAll('.hall__type').forEach((panel) => {
    const word = panel.firstElementChild
    word.style.cssText = 'font-size:100px;transform:none'
    const pad = parseFloat(getComputedStyle(panel).paddingLeft)
    const W = panel.clientWidth - pad * 2
    const H = panel.clientHeight * 0.76
    const w = word.offsetWidth / 100
    const h = word.offsetHeight / 100
    const size = Math.min(W / w, H / h)
    word.style.cssText = `font-size:${size.toFixed(2)}px;transform:scaleX(${Math.min(1.5, W / (w * size)).toFixed(3)})`
  })
}

export default function About() {
  const root = useRef(null)

  useGSAP(
    () => {
      if (reducedMotion()) return
      const $ = (s) => root.current.querySelector(s)
      const pin = $('.about__pin')
      const pic = $('.about__pic')
      const full = $('.about__full')
      const eyes = $('.about__eyes')
      const frame = $('.about__frame')
      let m = null

      const measure = () => {
        setWalls(root.current)
        const W = pin.clientWidth
        const H = pin.clientHeight
        const tall = W / H < 0.95
        const bar = H * (tall ? 0.27 : 0.0856)
        const box = { x: frame.offsetLeft, y: frame.offsetTop, w: frame.offsetWidth, h: frame.offsetHeight }
        const wEnd = Math.max(box.w, box.h * RATIO)
        // large enough for the close-up to cover the letterbox, measured from the eyes outwards
        const wide = Math.min(LOOK.x - EYES.x, EYES.x + EYES.w - LOOK.x) * 2
        const high = Math.min(LOOK.y - EYES.y, EYES.y + EYES.h - LOOK.y) * 2
        const wStart = Math.max(W / wide, ((H - bar * 2) * RATIO) / high)
        full.style.width = `${wEnd}px`
        eyes.style.width = `${wStart * EYES.w}px`
        m = { W, H, bar, box, wEnd, wStart }
      }
      const shot = { p: 0, lid: 0 }
      const draw = () => {
        if (!m) measure()
        const { W, H, bar, box, wEnd, wStart } = m
        const e = inOut(shot.p)
        const w = Math.exp(lerp(Math.log(wStart * (1 + 0.05 * (1 - shot.p))), Math.log(wEnd), e))
        const h = w / RATIO
        const ax = lerp(W / 2, box.x + box.w / 2 + (LOOK.x - 0.5) * wEnd, e)
        const ay = lerp(H / 2, box.y + LOOK.y * (wEnd / RATIO), e)
        const x = ax - LOOK.x * w
        const y = ay - LOOK.y * h
        full.style.transform = `translate3d(${x}px,${y}px,0) scale(${w / wEnd})`
        eyes.style.transform = `translate3d(${x + EYES.x * w}px,${y + EYES.y * h}px,0) scale(${w / wStart})`
        eyes.style.opacity = 1 - span(e, 0.25, 0.5)
        // the letterbox starts shut and opens like an eyelid
        const slit = (H / 2 - bar) * (1 - inOut(shot.lid))
        pic.style.clipPath = `inset(${lerp(bar, box.y, e) + slit}px ${lerp(0, W - box.x - box.w, e)}px ${lerp(bar, H - box.y - box.h, e) + slit}px ${lerp(0, box.x, e)}px)`
      }
      measure()
      draw()
      ScrollTrigger.addEventListener('refreshInit', measure)
      document.fonts.ready.then(() => root.current && measure())

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '.about__open', start: 'top top', end: 'bottom bottom', scrub: 0.5, onRefresh: draw },
      })
      tl.to(shot, { lid: 1, duration: 0.42, onUpdate: draw }, 0)
        .to(shot, { p: 1, duration: 1.15, onUpdate: draw }, 0.34)
        .from('.about__name .slab', { yPercent: 135, duration: 0.42, ease: 'power3.out' }, 1.12)
        .from('.about__id .cap', { yPercent: 160, duration: 0.34, stagger: 0.08, ease: 'power3.out' }, 1.25)
        .fromTo('.about__intro', { opacity: 0 }, { opacity: 1, duration: 0.16 }, 1.3)
        .fromTo('.about__intro span', { opacity: 0.16 }, { opacity: 1, duration: 0.14, stagger: 0.026 }, 1.42)
        .from('.about__edu', { clipPath: 'inset(0 100% 0 0)', duration: 0.4, ease: 'power2.inOut' }, '>-0.12')
        .to({}, { duration: 0.3 })

      // the corridor of focus areas: a dolly to the red wall at the far end
      const world = $('.hall__world')
      const hall = $('.hall__pin')
      const run = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '.hall',
          start: 'top 30%',
          end: 'bottom bottom',
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            hall.style.visibility = self.progress > 0.9995 ? 'hidden' : ''
          },
        },
      })
      const depth = () => $('.hall__floor').offsetHeight
      run
        .fromTo(world, { z: () => -depth() * 0.1 }, { z: depth, duration: 1, ease: 'power1.inOut' }, 0)
        .fromTo(world, { rotateZ: -3, x: '-3vw' }, { rotateZ: 2.2, x: '3vw', duration: 0.5, ease: 'sine.inOut' }, 0)
        .to(world, { rotateZ: 0, x: 0, duration: 0.42, ease: 'sine.inOut' }, 0.52)
        .fromTo('.hall__cap', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.12 }, 0.72)
        .fromTo('.hall__shade', { opacity: 0.86 }, { opacity: 0, duration: 0.5 }, 0.42)

      return () => ScrollTrigger.removeEventListener('refreshInit', measure)
    },
    { scope: root },
  )

  return (
    <section className="about" id="about" ref={root} aria-labelledby="about-name">
      <div className="about__open">
        <div className="about__pin">
          <div className="about__pic">
            <img className="about__full" src={art('me-red')} width="1300" height="2110" alt="Comic drawing of Kabish in red and black, holding up his phone" />
            <img className="about__eyes" src={art('gaze')} alt="" />
          </div>
          <div className="about__frame" aria-hidden="true" />
          <div className="about__text">
            <h2 className="about__name" id="about-name">
              <Slab>{about.name}</Slab>
            </h2>
            <p className="about__id">
              {about.identity.map((l) => (
                <span className="mask" key={l}>
                  <Cap>{l}</Cap>
                </span>
              ))}
            </p>
            <p className="about__intro">
              {about.intro.split(' ').map((w, i) => (
                <span key={i}>{w} </span>
              ))}
            </p>
            <div className="about__edu">
              <h3 className="sr">Education</h3>
              <p>
                <strong>{about.education.degree}</strong>
                <br />
                {about.education.school}
              </p>
              <Cap className="about__years">{about.education.years}</Cap>
            </div>
          </div>
        </div>
      </div>

      <div className="hall">
        <div className="hall__pin">
          <h3 className="caption hall__cap">Focus areas</h3>
          <div className="hall__world">
            <div className="hall__floor" aria-hidden="true" />
            <ul>
              {about.focus.map((f, i) => {
                const h = HALL[i]
                return (
                  <li key={f} className={`hall__wall is-${h.side} is-${h.tone}`} style={{ '--at': h.at }}>
                    <span className="hall__type">
                      <span className="hall__word">
                        {f.split(' ').map((w) => (
                          <Cap key={w}>{w}</Cap>
                        ))}
                      </span>
                    </span>
                    {h.img && <img src={art(h.img)} alt="" loading="lazy" />}
                  </li>
                )
              })}
            </ul>
            <div className="hall__end" aria-hidden="true">
              <div className="wall-title">
                <Slab>Projects</Slab>
              </div>
              <div className="hall__shade" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
