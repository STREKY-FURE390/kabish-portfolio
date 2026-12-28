import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { art } from '../art.js'
import { achievements, experience, skills } from '../data.js'
import { gsap, reducedMotion } from '../scroll.js'
import { Cap, Plate, Slab } from '../ui.jsx'

export function Experience() {
  const root = useRef(null)
  useGSAP(
    () => {
      if (reducedMotion()) return
      const swing = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 55%', end: 'top -45%', scrub: 0.5 }, defaults: { ease: 'none' } })
      swing
        .fromTo('.exp__plate', { rotateY: -84, z: -260, transformOrigin: '0% 50%' }, { rotateY: 0, z: 0, duration: 1, ease: 'power2.out' }, 0)
        .fromTo('.exp__role .slab', { x: (i) => (i ? '70vw' : '-70vw') }, { x: 0, duration: 0.7, stagger: 0.08, ease: 'power3.out' }, 0.3)
        .fromTo('.exp__cap', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.2)
      gsap.fromTo('.exp__art', { xPercent: 0 }, { xPercent: -58, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.3 } })
      gsap.fromTo('.exp__sheen', { xPercent: -130 }, { xPercent: 330, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 30%', end: 'bottom 80%', scrub: 0.4 } })
    },
    { scope: root },
  )
  return (
    <section className="exp" id="experience" ref={root} aria-labelledby="exp-title">
      <div className="exp__pin">
        <h2 className="caption exp__cap" id="exp-title">
          Experience
        </h2>
        <div className="exp__lock">
          <div className="exp__stage">
            <div className="exp__plate">
              <div className="exp__win" aria-hidden="true">
                <div className="exp__art">
                  {['clack', 'zap', 'ship', 'boom'].map((n) => (
                    <img key={n} src={art(n)} alt="" loading="lazy" />
                  ))}
                </div>
              </div>
              <Plate text={experience.company} title={experience.company} wall={6} />
              <span className="exp__glint" aria-hidden="true">
                <span className="exp__sheen" />
              </span>
            </div>
          </div>
          <p className="exp__role">
            <Slab>AI Architect</Slab> <Slab>Intern</Slab>
          </p>
        </div>
      </div>
    </section>
  )
}

export function Achievements() {
  const root = useRef(null)
  useGSAP(
    () => {
      if (reducedMotion()) return
      const cells = gsap.utils.toArray('.cell', root.current)
      const from = [
        { x: '-60vw', rotate: -5 },
        { x: '60vw', rotate: 5 },
        { y: '70vh', rotate: 4 },
        { y: '80vh', rotate: -4 },
      ]
      // distance from the top of the section, whatever a panel's entrance is doing to it
      const topOf = (el) => {
        let y = 0
        for (let n = el; n && n !== root.current; n = n.offsetParent) y += n.offsetTop
        return y
      }
      gsap.matchMedia(root).add({ wide: '(min-aspect-ratio: 95/100)', tall: '(max-aspect-ratio: 95/100)' }, ({ conditions }) => {
        const { wide } = conditions
        if (wide) {
          const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top 72%', end: 'top top', scrub: 0.5 }, defaults: { ease: 'power3.out' } })
          cells.forEach((c, i) => tl.fromTo(c, from[i], { x: 0, y: 0, rotate: 0, duration: 1 }, i * 0.17))
        } else {
          cells.forEach((c, i) => {
            const st = { trigger: root.current, start: () => `top+=${topOf(c)} 100%`, end: () => `top+=${topOf(c)} 52%`, scrub: 0.5, invalidateOnRefresh: true }
            gsap.fromTo(c, { x: i % 2 ? '70vw' : '-70vw', rotate: i % 2 ? 5 : -5 }, { x: 0, rotate: 0, ease: 'power2.out', scrollTrigger: st })
          })
        }
        gsap.utils.toArray('.stamp', root.current).forEach((s, i) =>
          gsap.fromTo(
            s,
            { scale: 2.6, autoAlpha: 0, rotate: 12 },
            {
              scale: 1,
              autoAlpha: 1,
              rotate: -7,
              duration: 0.32,
              ease: 'power4.in',
              scrollTrigger: { trigger: root.current, start: wide ? `top -${4 + i * 11}%` : () => `top+=${topOf(s)} 74%`, toggleActions: 'play none none reverse' },
            },
          ),
        )
      })
      gsap.fromTo('.cell__rays', { rotate: -14 }, { rotate: 26, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } })
    },
    { scope: root },
  )
  return (
    <section className="ach" id="achievements" ref={root} aria-labelledby="ach-title">
      <div className="ach__pin">
        <h2 className="caption" id="ach-title">
          Achievements
        </h2>
        <ul className="ach__page">
          {achievements.map((a, i) => (
            <li className={`cell cell--${i + 1}`} key={a.event}>
              <div className="cell__rays" aria-hidden="true" />
              <div className="cell__in">
                {a.mark ? (
                  <>
                    <p className="cell__mark">
                      <Slab aria-hidden="true">{a.mark}</Slab>
                    </p>
                    <h3 className="cell__event">{a.event}</h3>
                    <p className="cell__place">{a.place}</p>
                  </>
                ) : (
                  <>
                    <h3 className="cell__big" aria-label={a.event}>
                      {a.lines.map((l) => (
                        <Cap key={l}>{l}</Cap>
                      ))}
                    </h3>
                    <p className="stamp">
                      <Cap>{a.place}</Cap>
                    </p>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// Sets every line to the full width of the page: words side by side when it is wide, one per line when it is tall.
function setLines(root) {
  root.querySelectorAll('.band__rows').forEach((box) => {
    const stacked = getComputedStyle(box).getPropertyValue('--stack').trim() === '1'
    const lines = [...box.querySelectorAll(stacked ? '.band__row > li' : '.band__row')]
    box.querySelectorAll('.band__row, .band__row > li').forEach((el) => (el.style.fontSize = ''))
    lines.forEach((el) => (el.style.fontSize = '100px'))
    const em = lines.map((el) => [...(stacked ? [el] : el.children)].reduce((sum, li) => sum + inkWidth(li.firstElementChild), 0) / 100)
    lines.forEach((el, i) => {
      const gaps = stacked ? 0 : (el.children.length - 1) * GAP
      el.style.fontSize = `calc(100cqw / ${(em[i] + gaps).toFixed(4)})`
    })
  })
}
const GAP = 0.3
const inkWidth = (cap) => {
  const s = getComputedStyle(cap)
  return cap.offsetWidth + parseFloat(s.marginLeft) + parseFloat(s.marginRight)
}

export function Skills() {
  const root = useRef(null)
  useGSAP(
    () => {
      setLines(root.current)
      const again = () => root.current && setLines(root.current)
      document.fonts.ready.then(again)
      const tall = window.matchMedia('(max-aspect-ratio: 95/100)')
      tall.addEventListener('change', again)
      if (!reducedMotion()) {
        gsap.utils.toArray('.band', root.current).forEach((band) => {
          band.querySelectorAll('.band__row').forEach((row, i) => {
            const st = { trigger: band, start: () => `top+=${row.offsetTop} 104%`, end: () => `top+=${row.offsetTop} 46%`, scrub: 0.5, invalidateOnRefresh: true }
            gsap.fromTo(row, { x: () => (i % 2 ? 0.62 : -0.62) * window.innerWidth }, { x: 0, ease: 'power2.out', scrollTrigger: st })
          })
        })
      }
      return () => tall.removeEventListener('change', again)
    },
    { scope: root },
  )
  return (
    <section className="skills" id="skills" ref={root} aria-labelledby="skills-title">
      <h2 className="sr" id="skills-title">
        Skills
      </h2>
      {skills.map((g, i) => (
        <div className={`band ${i % 2 ? 'is-red' : 'is-black'}`} key={g.group}>
          <h3 className="caption">{g.group}</h3>
          <div className="band__rows">
            {g.rows.map((row) => (
              <ul className="band__row" key={row[0]}>
                {row.map((s) => (
                  <li key={s}>
                    <Cap>{s}</Cap>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
