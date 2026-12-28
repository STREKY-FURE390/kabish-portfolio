import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './Header.jsx'
import Hero from './sections/Hero.jsx'
import About from './sections/About.jsx'
import Projects from './sections/Projects.jsx'
import { Achievements, Experience, Skills } from './sections/Credits.jsx'
import Contact from './sections/Contact.jsx'
import { goTo, gsap, reducedMotion, ScrollTrigger, startScroll } from './scroll.js'

export default function App() {
  const header = useRef(null)
  const film = useRef(null)
  const [phase, setPhase] = useState('load')
  const onPhase = useCallback((p) => setPhase(p), [])

  useEffect(() => {
    const stop = startScroll()
    const lid = (on) => () => header.current?.classList.toggle('has-lid', on)
    const bar = gsap.matchMedia()
    bar.add({ wide: '(min-aspect-ratio: 6/5)', tall: '(max-aspect-ratio: 6/5)' }, ({ conditions }) => {
      // where the project pictures sit on top (projects.css), the bar comes in earlier
      ScrollTrigger.create({ trigger: conditions.tall ? '#projects' : '#experience', start: 'top top', end: 'max', onEnter: lid(true), onLeaveBack: lid(false) })
    })
    // measure again once the display type has its real width
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh()
      const { hash } = window.location
      if (hash.length > 1 && hash !== '#top') goTo(hash, { instant: true })
    })
    return () => {
      bar.revert()
      stop()
    }
  }, [])

  return (
    <>
      <Header ref={header} />
      <main>
        <Hero header={header} api={film} onPhase={onPhase} />
        <About />
        <Projects />
        <Experience />
        <Achievements />
        <Skills />
        <Contact canReplay={!reducedMotion() && phase === 'live'} onReplay={() => film.current?.replay()} />
      </main>
    </>
  )
}
