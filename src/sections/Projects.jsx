import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useGSAP } from '@gsap/react'
import { art } from '../art.js'
import { projects } from '../data.js'
import { gsap, hold, reducedMotion, ScrollTrigger } from '../scroll.js'
import { Slab } from '../ui.jsx'

const num = (i) => `Project ${String(i + 1).padStart(2, '0')}`

function Art({ id, eager }) {
  return (
    <picture>
      <source media="(max-aspect-ratio: 95/100)" srcSet={art(`${id}-m`)} />
      <img src={art(id)} alt="" width="2000" height="1250" loading={eager ? 'eager' : 'lazy'} />
    </picture>
  )
}

export default function Projects() {
  const root = useRef(null)
  const dialog = useRef(null)
  const sheet = useRef(null)
  const scene = useRef(null)
  const opened = useRef(0)
  const [at, setAt] = useState(0)
  const p = projects[at]

  useGSAP(
    () => {
      if (reducedMotion()) return
      const panels = gsap.utils.toArray('.proj', root.current)
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom bottom', scrub: 0.45, invalidateOnRefresh: true },
      })
      tl.to({}, { duration: 0.28 })
      let last = root.current.querySelector('.work__title')
      panels.forEach((el, i) => {
        const edge = el.previousElementSibling
        const across = i % 2 === 0
        // slanted, like the gutter between two comic panels
        const from = across ? 'polygon(100% 0%, 160% 0%, 160% 100%, 124% 100%)' : 'polygon(0% 124%, 100% 100%, 100% 160%, 0% 160%)'
        const to = across ? 'polygon(-24% 0%, 160% 0%, 160% 100%, 0% 100%)' : 'polygon(0% 0%, 100% -24%, 100% 160%, 0% 160%)'
        const q = gsap.utils.selector(el)
        tl.addLabel(`p${i}`)
        tl.set([el, edge], { visibility: 'visible' }, `p${i}`)
        tl.fromTo(edge, { clipPath: from }, { clipPath: to, duration: 0.94, ease: 'power2.inOut' }, `p${i}`)
        tl.fromTo(el, { clipPath: from }, { clipPath: to, duration: 1, ease: 'power2.inOut' }, `p${i}`)
        tl.to(last, across ? { xPercent: -26, duration: 1, ease: 'power2.inOut' } : { yPercent: -26, duration: 1, ease: 'power2.inOut' }, `p${i}`)
        tl.fromTo(
          q('.proj__art'),
          across ? { xPercent: 34, scale: 1.16 } : { yPercent: 34, scale: 1.16 },
          { xPercent: 0, yPercent: 0, scale: 1, duration: 1.15, ease: 'power2.out' },
          `p${i}`,
        )
        tl.fromTo(q('.proj__name .slab'), across ? { x: '46vw' } : { y: '70vh' }, { x: 0, y: 0, duration: 0.95, stagger: 0.07, ease: 'power3.out' }, `p${i}+=0.12`)
        tl.fromTo(q('.proj__in'), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.07, ease: 'power2.out' }, `p${i}+=0.8`)
        tl.addLabel(`rest${i}`, `p${i}+=1.25`)
        tl.fromTo(q('.proj__art'), { scale: 1 }, { scale: 1.05, duration: 0.75, immediateRender: false }, `p${i}+=1.2`)
        tl.set(last, { visibility: 'hidden' }, `p${i}+=1.02`)
        last = el
      })
      scene.current = tl

      // tabbing to a button in a panel that is not on stage brings that panel on stage
      const onFocus = (e) => {
        const i = panels.indexOf(e.target.closest('.proj'))
        if (i < 0) return
        const y = restAt(i)
        if (Math.abs(window.scrollY - y) > window.innerHeight * 0.55) window.scrollTo(0, y)
      }
      const el = root.current
      el.addEventListener('focusin', onFocus)
      return () => el.removeEventListener('focusin', onFocus)
    },
    { scope: root },
  )

  // scroll position at which panel i stands still
  const restAt = (i) => {
    const tl = scene.current
    if (!tl) return root.current.querySelectorAll('.proj')[i].getBoundingClientRect().top + window.scrollY
    const { start, end } = tl.scrollTrigger
    return start + ((tl.labels[`rest${i}`] + 0.15) / tl.duration()) * (end - start)
  }

  const show = (i) => {
    opened.current = i
    flushSync(() => setAt(i))
    dialog.current.showModal()
    sheet.current.scrollTop = 0
    hold('project', true)
    if (reducedMotion()) return
    gsap.fromTo(
      sheet.current,
      { clipPath: 'polygon(100% 0%, 130% 0%, 130% 100%, 118% 100%)' },
      { clipPath: 'polygon(-18% 0%, 130% 0%, 130% 100%, 0% 100%)', duration: 0.75, ease: 'expo.inOut' },
    )
    gsap.from(sheet.current.querySelectorAll('[data-in]'), { y: 40, autoAlpha: 0, duration: 0.55, stagger: 0.06, delay: 0.38, ease: 'power3.out', clearProps: 'all' })
  }
  const step = (d) => {
    setAt((i) => (i + d + projects.length) % projects.length)
    sheet.current.scrollTop = 0
    if (reducedMotion()) return
    gsap.fromTo(
      sheet.current.querySelectorAll('[data-in]'),
      { x: 60 * d, autoAlpha: 0 },
      { x: 0, autoAlpha: 1, duration: 0.45, stagger: 0.04, ease: 'power3.out', clearProps: 'all' },
    )
  }
  const hide = () => {
    // if you stepped to another project, the page behind the panel is there when it slides away
    const moved = at !== opened.current
    hold('project', false)
    if (moved) window.scrollTo(0, restAt(at))
    const done = () => {
      dialog.current?.close()
      if (moved) root.current.querySelectorAll('.proj')[at].querySelector('.btn').focus({ preventScroll: true })
    }
    if (reducedMotion()) return done()
    gsap.to(sheet.current, { clipPath: 'polygon(100% 0%, 130% 0%, 130% 100%, 118% 100%)', duration: 0.5, ease: 'expo.in', onComplete: done })
  }

  return (
    <section className="work" id="projects" ref={root} aria-labelledby="work-title">
      <div className="work__pin">
        <div className="work__title wall-title">
          <h2 id="work-title">
            <Slab>Projects</Slab>
          </h2>
        </div>
        {projects.map((x, i) => (
          <PanelPair key={x.id} x={x} i={i} onOpen={() => show(i)} />
        ))}
      </div>

      <dialog
        className="sheet"
        ref={dialog}
        aria-labelledby="sheet-title"
        onCancel={(e) => {
          e.preventDefault()
          hide()
        }}
        onClick={(e) => e.target === dialog.current && hide()}
      >
        <div className={`sheet__in ${at % 2 ? 'is-red' : 'is-black'}`} ref={sheet} data-lenis-prevent>
          <div className="sheet__bar">
            <p className="caption">{num(at)}</p>
            <button className="menu-btn" type="button" onClick={hide}>
              Close
            </button>
          </div>
          <div className="sheet__art" aria-hidden="true">
            <img src={art(`${p.id}-m`)} alt="" />
          </div>
          <div className="sheet__body">
            <h3 id="sheet-title" className="sheet__name" data-lines={p.title.length} data-in>
              {p.title.map((l) => (
                <Slab key={l}>{l}</Slab>
              ))}
            </h3>
            <p className="sheet__line" data-in>
              {p.line}
            </p>
            <p className="sheet__more" data-in>
              {p.more}
            </p>
            <dl className="sheet__facts" data-in>
              <div>
                <dt>Type</dt>
                <dd>{p.kind}</dd>
              </div>
              {p.built.length > 0 && (
                <div>
                  <dt>Built with</dt>
                  <dd>{p.built.join(', ')}</dd>
                </div>
              )}
            </dl>
            <div className="sheet__nav" data-in>
              <button className="btn" type="button" onClick={() => step(-1)}>
                Previous
              </button>
              <button className="btn btn--solid" type="button" onClick={() => step(1)}>
                Next project
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </section>
  )
}

function PanelPair({ x, i, onOpen }) {
  return (
    <>
      <div className="proj__edge" aria-hidden="true" />
      <article className={`proj proj--${x.id} ${i % 2 ? 'is-red' : 'is-black'}`} aria-labelledby={`${x.id}-name`}>
        <div className="proj__art">
          <Art id={x.id} eager={i === 0} />
        </div>
        <div className="proj__text">
          <p className="caption proj__in">{num(i)}</p>
          <h3 className="proj__name" id={`${x.id}-name`} data-lines={x.title.length}>
            {x.title.map((l) => (
              <Slab key={l}>{l}</Slab>
            ))}
          </h3>
          <p className="proj__line proj__in">{x.line}</p>
          <button className="btn proj__in" type="button" aria-haspopup="dialog" onClick={onOpen} aria-label={`Details: ${x.title.join(' ')}`}>
            Details
          </button>
        </div>
      </article>
    </>
  )
}
