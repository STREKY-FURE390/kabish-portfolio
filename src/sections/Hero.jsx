import { useCallback, useEffect, useRef, useState } from 'react'
import { art, loadAll } from '../art.js'
import { goTo, gsap, hold, reducedMotion, ScrollTrigger } from '../scroll.js'
import { setMotion } from '../motion.js'
import { CUE } from '../intro/cues.js'
import { clamp, curve, inOut, lerp, outCubic, smooth, span } from '../intro/ease.js'

const FILM = ['eyes', 'hand', 'face', 'clack', 'zap', 'boom', 'ship', 'look', 'monitor', 'figure', 'me-m', 'me-red', 'me-phone', 'p1-m', 'p2-m', 'p3-m', 'p4-m', 'p5-m', 'p6-m']

const hasWebGL = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
}

const walk = curve([
  [CUE.walk[0], 0],
  [CUE.walk[0] + 0.5, 0.2],
  [CUE.walk[1] - 0.35, 0.97],
  [CUE.walk[1] + 0.1, 1.09],
  [CUE.end - 0.15, 1],
])

export default function Hero({ header, onPhase, api }) {
  const root = useRef(null)
  const pin = useRef(null)
  const canvas = useRef(null)
  const me = useRef(null)
  const sharp = useRef(null)
  const pass = useRef(null)
  const copy = useRef(null)
  const line = useRef(null)
  const actions = useRef(null)
  const cut = useRef(null)
  const load = useRef(null)
  const skip = useRef(null)
  const [gl, setGl] = useState('off')

  const setPhase = useCallback(
    (p) => {
      document.documentElement.dataset.phase = p
      onPhase?.(p)
    },
    [onPhase],
  )

  useEffect(() => {
    let dead = false
    const reduced = reducedMotion()
    const still = reduced || navigator.connection?.saveData
    const deep = window.scrollY > 60 || (window.location.hash && window.location.hash !== '#top')
    const canGL = hasWebGL()
    const s = { stage: null, mode: 'wait', t: 0, rate: 1, exit: 0, dirty: true, slow: 0, count: 0, target: { x: 0, y: 0 }, film: false }

    // ---- layout ----
    const bars = pin.current.querySelectorAll('.bar')
    const box = (el) => {
      let x = 0
      let y = 0
      let n = el
      while (n && n !== pin.current) {
        x += n.offsetLeft
        y += n.offsetTop
        n = n.offsetParent
      }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight }
    }
    const measure = () => {
      s.w = pin.current.clientWidth
      s.h = pin.current.clientHeight
      const name = pin.current.querySelector('.hero__name')
      const role = pin.current.querySelector('.hero__role')
      if (s.w / s.h < 0.95) pin.current.style.setProperty('--me-b', `${Math.round(s.h - box(name).y - box(name).h * 0.1)}px`)
      s.me = { x: s.w - me.current.offsetWidth + 14, w: me.current.offsetWidth }
      if (s.stage) {
        const logo = header.current.querySelector('.logo')
        const st = getComputedStyle(header.current)
        s.stage.resize(s.w, s.h)
        s.stage.place({ name: box(name), role: box(role), logo: { x: parseFloat(st.paddingLeft), y: parseFloat(st.paddingTop), w: logo.offsetWidth, h: logo.offsetHeight } })
      }
      s.dirty = true
    }

    // ---- the page elements that take part in the film ----
    const dom = (t) => {
      const bar = s.stage.bar * s.h * (1 - smooth(span(t, ...CUE.red)))
      bars.forEach((b) => b.style.setProperty('--h', `${bar.toFixed(1)}px`))
      const k = walk(t)
      const from = -(s.me.x + s.me.w * 1.25)
      const x = k <= 1 ? lerp(from, 0, k) : (k - 1) * s.me.w * 1.9
      const lit = smooth(span(t, CUE.walk[1] - 0.18, CUE.walk[1] + 0.22))
      me.current.style.visibility = t < CUE.walk[0] ? 'hidden' : 'visible'
      me.current.style.transform = `translate3d(${x.toFixed(1)}px,${(Math.sin(t * 8.5) * 5 * (1 - lit)).toFixed(1)}px,0)`
      sharp.current.style.opacity = lit
      pass.current.style.opacity = 1 - smooth(span(lit, 0.45, 1))
      const line1 = outCubic(span(t, CUE.copy, CUE.copy + 0.7))
      line.current.style.opacity = line1
      line.current.style.transform = `translateY(${(1 - line1) * 18}px)`
      const act = outCubic(span(t, CUE.copy + 0.25, CUE.copy + 0.95))
      actions.current.style.opacity = act
      actions.current.style.transform = `translateY(${(1 - act) * 18}px)`
      copy.current.style.visibility = t < CUE.copy ? 'hidden' : 'visible'
      header.current.classList.toggle('has-logo', t >= CUE.plate[1])
      header.current.style.setProperty('--label', smooth(span(t, CUE.copy + 0.5, CUE.copy + 1)))
      skip.current.style.opacity = 0.86 * (1 - span(t, CUE.end - 0.6, CUE.end - 0.2))
      return s.me.x + x + s.me.w * 0.52
    }
    const clear = () => {
      bars.forEach((b) => b.style.setProperty('--h', '0px'))
      for (const el of [root.current, me.current, sharp.current, line.current, actions.current, copy.current]) el.removeAttribute('style')
      pass.current.style.opacity = cut.current.style.opacity = 0
      header.current.classList.remove('has-logo')
    }

    // ---- leaving the hero: the camera pushes into the letters, the red wall goes black ----
    const leave = (e) => {
      if (s.mode !== 'live') return
      s.exit = e
      s.dirty = true
      const gone = smooth(span(e, 0.02, 0.24))
      copy.current.style.opacity = 1 - gone
      copy.current.style.visibility = gone > 0.99 ? 'hidden' : 'visible'
      copy.current.style.transform = reduced ? '' : `translateY(${-e * 90}px)`
      const m = inOut(e)
      const dark = smooth(span(e, 0.6, 0.8))
      me.current.style.transform = reduced ? '' : `translate3d(${(m * 150).toFixed(2)}%,${(m * 16).toFixed(2)}%,0) scale(${(1 + m * 0.7).toFixed(3)})`
      me.current.style.opacity = 1 - dark
      const bar = smooth(span(e, 0.25, 0.8)) * (s.stage?.bar ?? 0.0856) * s.h
      bars.forEach((b) => b.style.setProperty('--h', `${bar.toFixed(1)}px`))
      cut.current.style.opacity = s.stage ? 0 : dark
      // the next scene waits underneath, already in place
      root.current.style.visibility = e > 0.9995 && !reduced ? 'hidden' : ''
    }

    const live = () => {
      s.mode = 'live'
      clear()
      hold('film', false)
      setPhase('live')
      s.stage?.rest?.()
      s.film = false
      ScrollTrigger.refresh()
      leave(st.progress)
    }

    // ---- clock ----
    const tick = (_, delta) => {
      if (dead) return
      if (s.mode === 'film') {
        const dt = Math.min(delta, 60) / 1000
        s.t = Math.min(CUE.end, s.t + dt * s.rate)
        const walker = dom(s.t)
        s.stage.frame(s.t, walker)
        s.stage.render()
        // a slow machine gets fewer pixels, never fewer frames
        // (the first half second is start-up work and says nothing about the machine)
        if (++s.count > 0) s.slow += Math.min(delta, 100)
        if (s.count === 24) {
          if (s.slow / 24 > 25 && s.stage.quality > 0.5) {
            s.stage.quality *= 0.78
            s.stage.resize(s.w, s.h)
          }
          s.slow = s.count = 0
        }
        if (s.t >= CUE.end) live()
        return
      }
      if (s.mode !== 'live' || !s.stage || !s.onscreen) return
      const p = s.stage.pointer
      const dx = s.target.x - p.x
      const dy = s.target.y - p.y
      if (Math.abs(dx) + Math.abs(dy) > 0.002) {
        const f = 1 - Math.exp(-delta / 160)
        p.x += dx * f
        p.y += dy * f
        s.dirty = true
      }
      if (!s.dirty) return
      s.dirty = false
      s.stage.settle(reduced ? 0 : s.exit)
      s.stage.render()
      sharp.current.style.transform = `translate3d(${(-p.x * 7).toFixed(2)}px,${(p.y * 4).toFixed(2)}px,0)`
    }

    const play = async () => {
      s.mode = 'wait'
      s.skipped = false
      clear() // a replay starts from wherever the scroll exit left things
      setPhase('load')
      hold('film', true)
      load.current.style.setProperty('--p', 0.04)
      try {
        const [{ Stage }, images] = await Promise.all([
          import('../intro/stage.js'),
          loadAll(FILM, (p) => load.current?.style.setProperty('--p', p)),
          document.fonts.load('300px "League Gothic"', 'KABISH'),
          document.fonts.load('300px Anton', 'KABISH!'),
          sharp.current.decode().catch(() => {}),
        ])
        if (dead) return
        if (!s.stage) s.stage = new Stage(canvas.current, { mobile: window.innerWidth < 800 })
        if (s.skipped) {
          measure()
          setGl('on')
          return
        }
        if (!s.stage.comic) s.stage.loadFilm(images)
        measure()
        await s.stage.warm()
        if (dead) return
        setGl('on')
        if (s.skipped) return
        s.t = 0
        s.rate = 1
        s.film = true
        s.slow = 0
        s.count = -30
        s.mode = 'film'
        setPhase('film')
      } catch (error) {
        console.warn('Intro unavailable, showing the page directly.', error)
        if (!dead) live()
      }
    }

    const finish = () => {
      if (s.mode === 'wait') {
        s.skipped = true
        live()
        return
      }
      if (s.mode !== 'film' || s.t > CUE.plate[0] || s.rate > 1) return
      s.rate = 1.0001
      gsap.to(cut.current, {
        opacity: 1,
        duration: 0.14,
        ease: 'none',
        onComplete: () => {
          s.t = CUE.plate[0]
          s.rate = 2.3
          gsap.to(cut.current, { opacity: 0, duration: 0.22, ease: 'none' })
        },
      })
    }

    const still3d = async () => {
      live()
      if (!canGL) return
      try {
        const { Stage } = await import('../intro/stage.js')
        if (dead) return
        s.stage = new Stage(canvas.current, { mobile: window.innerWidth < 800 })
        measure()
        s.stage.settle(s.exit)
        s.stage.render()
        setGl('on')
      } catch (error) {
        console.warn('3D title unavailable.', error)
      }
    }

    const st = ScrollTrigger.create({ trigger: root.current, start: 'top top', end: 'bottom bottom', onUpdate: (self) => leave(self.progress) })
    const io = new IntersectionObserver(([e]) => {
      s.onscreen = e.isIntersecting
      s.dirty = true
    })
    io.observe(pin.current)
    const ro = new ResizeObserver(measure)
    ro.observe(pin.current)
    gsap.ticker.add(tick)

    const move = (e) => {
      if (e.pointerType === 'touch' || reduced) return
      s.target.x = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1)
      s.target.y = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1)
    }
    const nudge = (e) => {
      if (s.mode !== 'film' || (e.type === 'wheel' && Math.abs(e.deltaY) < 8)) return
      finish()
    }
    const key = (e) => {
      if (s.mode === 'film' && ['Escape', ' ', 'ArrowDown', 'PageDown', 'End'].includes(e.key) && e.target.tagName !== 'BUTTON') finish()
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('wheel', nudge, { passive: true })
    window.addEventListener('touchmove', nudge, { passive: true })
    window.addEventListener('keydown', key)
    canvas.current.addEventListener('webglcontextlost', () => {
      setGl('off')
      if (s.mode === 'film') live()
      s.stage = null
    })

    measure()
    api.current = {
      skip: finish,
      replay: () => {
        if (!canGL) return
        window.scrollTo(0, 0)
        play()
      },
    }
    if (import.meta.env.DEV)
      window.__film = {
        s,
        seek(t) {
          s.mode = 'seek'
          s.t = t
          s.stage.frame(t, dom(t))
          s.stage.render()
        },
        live,
      }
    if (canGL && !still && !deep) play()
    else still3d()

    return () => {
      dead = true
      hold('film', false)
      gsap.ticker.remove(tick)
      st.kill()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', move)
      window.removeEventListener('wheel', nudge)
      window.removeEventListener('touchmove', nudge)
      window.removeEventListener('keydown', key)
      s.stage?.dispose()
    }
  }, [api, header, setPhase])

  const jump = (to) => (e) => {
    e.preventDefault()
    goTo(to)
  }

  return (
    <section className="hero" id="top" ref={root} data-gl={gl} aria-label="Introduction">
      <div className="hero__pin" ref={pin}>
        <canvas className="hero__gl" ref={canvas} aria-hidden="true" />
        <div className="hero__me" ref={me}>
          <img className="is-shadow" src={art('me-shadow')} alt="" />
          <img className="is-pass" ref={pass} src={art('me-pass')} alt="" style={{ opacity: 0 }} />
          <img
            className="is-sharp"
            ref={sharp}
            src={art('me')}
            srcSet={`${art('me-m')} 620w, ${art('me')} 1123w`}
            sizes="(max-aspect-ratio: 95/100) 90vw, 46vw"
            width="1123"
            height="1548"
            alt="Comic-book drawing of Kabish in a black shirt, looking off to the side"
            fetchPriority="high"
          />
        </div>
        <div className="hero__copy" ref={copy}>
          <h1 className="hero__title">
            <span className="hero__name">
              <span className="cap metal">Kabish</span>
            </span>{' '}
            <span className="hero__role">
              <span className="cap metal">AI &amp; ML Engineer</span>
            </span>
          </h1>
          <p className="hero__line" ref={line}>
            <span>BUILDING INTELLIGENT SYSTEMS.</span> <span>EXPLORING THE FUTURE OF AI.</span>
          </p>
          <div className="hero__actions" ref={actions}>
            <a className="btn btn--solid" href="#projects" onClick={jump('#projects')}>
              See projects
            </a>
            <a className="btn" href="#contact" onClick={jump('#contact')}>
              Contact
            </a>
            {reducedMotion() && (
              <button className="btn" type="button" onClick={() => setMotion(true)}>
                Play intro
              </button>
            )}
          </div>
        </div>
        <div className="hero__cut" ref={cut} />
        <div className="bar bar--t" />
        <div className="bar bar--b" />
        <div className="hero__load" ref={load} aria-hidden="true" />
        <button className="hero__skip" ref={skip} type="button" onClick={() => api.current?.skip()}>
          Skip intro
        </button>
      </div>
    </section>
  )
}
