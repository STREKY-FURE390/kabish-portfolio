import { useEffect, useRef, useState } from 'react'
import { goTo, gsap, hold, reducedMotion } from './scroll.js'
import { Cap, Plate } from './ui.jsx'
import { contact } from './data.js'

const LINKS = [
  ['About', '#about'],
  ['Projects', '#projects'],
  ['Experience', '#experience'],
  ['Achievements', '#achievements'],
  ['Skills', '#skills'],
  ['Contact', '#contact'],
]

export default function Header({ ref }) {
  const dialog = useRef(null)
  const sheet = useRef(null)
  const [open, setOpen] = useState(false)

  const show = () => {
    dialog.current.showModal()
    hold('menu', true)
    setOpen(true)
    if (reducedMotion()) return
    gsap.killTweensOf([sheet.current, '.menu__link', '.menu__foot > *'])
    gsap.fromTo(sheet.current, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'expo.inOut', clearProps: 'clipPath' })
    gsap.fromTo('.menu__link', { yPercent: 130, rotate: 5 }, { yPercent: 0, rotate: 0, duration: 0.8, ease: 'expo.out', stagger: 0.055, delay: 0.32, clearProps: 'transform' })
    gsap.fromTo('.menu__foot > *', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, stagger: 0.05, delay: 0.7 })
  }

  const hide = (after) => {
    const done = () => {
      dialog.current?.close()
      if (sheet.current) sheet.current.style.clipPath = ''
      hold('menu', false)
      setOpen(false)
      // closing hands focus back to the Menu button; after a jump it belongs to the section
      if (after) document.querySelector(after)?.focus({ preventScroll: true })
    }
    // move first, underneath the sheet, so the section is already there when it lifts
    if (after) {
      hold('menu', false)
      goTo(after, { instant: true })
    }
    if (reducedMotion()) return done()
    gsap.killTweensOf(sheet.current)
    gsap.fromTo(
      sheet.current,
      { clipPath: 'inset(0% 0% 0% 0%)' },
      { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.65, ease: 'expo.inOut', delay: after ? 0.12 : 0, onComplete: done },
    )
  }

  useEffect(() => () => hold('menu', false), [])

  return (
    <>
      <header className="top" ref={ref}>
        <a
          className="logo"
          href="#top"
          aria-label="Kabish, back to top"
          onClick={(e) => {
            e.preventDefault()
            goTo('#top')
          }}
        >
          <Plate />
        </a>
        <button className="menu-btn" type="button" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
          Menu
        </button>
      </header>

      <dialog
        className="menu"
        ref={dialog}
        aria-label="Menu"
        onCancel={(e) => {
          e.preventDefault()
          hide()
        }}
      >
        <div className="menu__sheet" ref={sheet}>
          <div className="menu__logo logo">
            <Plate />
          </div>
          <button className="menu-btn menu__close" type="button" onClick={() => hide()}>
            Close
          </button>
          <nav aria-label="Sections">
            <ul className="menu__list">
              {LINKS.map(([label, to]) => (
                <li key={to} style={{ overflow: 'visible' }}>
                  <a
                    href={to}
                    className="menu__link"
                    onClick={(e) => {
                      e.preventDefault()
                      hide(to)
                    }}
                  >
                    <Cap metal>{label}</Cap>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="menu__foot">
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <a href={contact.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <span>{contact.location}</span>
          </div>
        </div>
      </dialog>
    </>
  )
}
