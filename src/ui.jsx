import { useId, useMemo } from 'react'
import { platePath } from './intro/plate-path.js'

// The nameplate as a flat mark: brushed metal with the letters cut through it.
export function Plate({ text = 'KABISH', title, className, wall = 0, ...opts }) {
  const id = useId()
  const p = useMemo(() => platePath(text, opts), [text]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg className={className} viewBox={`0 0 ${p.w} ${p.h}`} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0efed" />
          <stop offset=".5" stopColor="#dddbd7" />
          <stop offset="1" stopColor="#b7b4af" />
        </linearGradient>
        <pattern id={`${id}s`} width="260" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 1.2h170M40 3.4h220M0 5.6h120" stroke="#000" strokeOpacity=".09" strokeWidth=".55" />
          <path d="M90 2.3h170M0 4.5h150" stroke="#fff" strokeOpacity=".35" strokeWidth=".5" />
        </pattern>
      </defs>
      {/* thickness of the metal, seen inside the cut letters */}
      {Array.from({ length: wall }, (_, i) => (
        <path
          key={i}
          d={p.d}
          fill={i === wall - 1 ? '#1d0104' : '#5a0008'}
          fillRule="evenodd"
          transform={`translate(${((wall - i) * 0.9).toFixed(2)} ${((wall - i) * 0.8).toFixed(2)})`}
        />
      ))}
      <path d={p.d} fill={`url(#${id}m)`} fillRule="evenodd" />
      <path d={p.d} fill={`url(#${id}s)`} fillRule="evenodd" />
    </svg>
  )
}

// Side bearings of the title face in thousandths of an em: left, right.
const BEARING = {
  A: [18, 18],
  B: [40, 24],
  C: [35, 35],
  D: [40, 34],
  E: [40, 40],
  F: [40, 4],
  G: [35, 40],
  H: [40, 40],
  I: [40, 40],
  J: [6, 40],
  K: [40, 10],
  L: [40, 4],
  M: [40, 40],
  N: [40, 40],
  O: [35, 35],
  P: [40, 19],
  Q: [35, 14],
  R: [40, 20],
  S: [18, 18],
  T: [10, 10],
  U: [40, 40],
  V: [15, 15],
  W: [15, 15],
  X: [15, 15],
  Y: [15, 15],
  Z: [15, 15],
  0: [33, 33],
  1: [20, 40],
  2: [35, 35],
  3: [30, 30],
  4: [18, 18],
  5: [30, 30],
  6: [30, 30],
  7: [18, 18],
  8: [26, 26],
  9: [30, 30],
}
const TRACK = 18 // letter-spacing of .cap

// Pulls a big line in by its bearings, so what lines up is the letters and not their invisible boxes.
function byInk(text) {
  const s = String(text).toUpperCase()
  const left = BEARING[s[0]]?.[0] ?? 0
  const right = (BEARING[s[s.length - 1]]?.[1] ?? 0) + TRACK
  return { marginLeft: `${-left / 1000}em`, marginRight: `${-right / 1000}em` }
}

// One line of condensed type, trimmed to its capitals.
export function Cap({ as: Tag = 'span', metal, className = '', children, ...rest }) {
  return (
    <Tag className={`cap ${metal ? 'metal ' : ''}${className}`} style={byInk(children)} {...rest}>
      {children}
    </Tag>
  )
}

// Metal letters with a solid side.
export function Slab({ children, className = '', ...rest }) {
  return (
    <span className={`slab ${className}`} data-t={children} style={byInk(children)} {...rest}>
      <span className="cap metal">{children}</span>
    </span>
  )
}
