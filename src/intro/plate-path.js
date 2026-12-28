// The same nameplate as a flat SVG path, for the logo and the Experience plate. No three.js here.
import data from './glyphs.json'

export function platePath(text, { sx = 1.2, track = 0.07, padX = 0.17, padY = 0.1375 } = {}) {
  let x = padX
  let d = ''
  const H = 1 + padY * 2
  const n = (v) => +(v * 100).toFixed(2)
  for (const ch of text) {
    const g = data.plate[ch]
    for (const c of g.d) {
      d += c[0]
      for (let i = 1; i < c.length; i += 2) d += `${n(x + c[i] * sx)} ${n(H - padY - c[i + 1])} `
    }
    x += g.w * sx + track
  }
  const W = x - track + padX
  return { d: `M0 0H${n(W)}V${n(H)}H0Z${d}`, w: n(W), h: n(H) }
}
