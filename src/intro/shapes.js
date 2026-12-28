import { Path, Shape, ShapePath } from 'three'
import data from './glyphs.json'

export const CAP = data.cap // cap height as a fraction of the em, per typeface

export function measure(face, text, track, sx = 1) {
  return [...text].reduce((w, ch) => w + data[face][ch].w * sx + track, -track)
}

// Outline of one glyph. Cap height is 1 unit; y points up.
export function glyphShapes(face, ch, x = 0, sx = 1) {
  const path = new ShapePath()
  for (const c of data[face][ch].d) {
    const X = (i) => x + c[i] * sx
    if (c[0] === 'M') path.moveTo(X(1), c[2])
    else if (c[0] === 'L') path.lineTo(X(1), c[2])
    else if (c[0] === 'Q') path.quadraticCurveTo(X(1), c[2], X(3), c[4])
    else if (c[0] === 'C') path.bezierCurveTo(X(1), c[2], X(3), c[4], X(5), c[6])
  }
  return path.toShapes()
}

export function layout(face, text, track, sx = 1) {
  let x = 0
  return [...text].map((ch) => {
    const at = x
    x += data[face][ch].w * sx + track
    return { ch, x: at, w: data[face][ch].w * sx }
  })
}

// The nameplate: a slab with the letters cut out of it, plus the islands left standing inside A and B.
export function cutPlate(text, { sx, track, padX, padY }) {
  const letters = layout('plate', text, track, sx)
  const last = letters[letters.length - 1]
  const width = last.x + last.w + padX * 2
  const height = 1 + padY * 2
  const slab = new Shape().moveTo(0, 0).lineTo(width, 0).lineTo(width, height).lineTo(0, height).lineTo(0, 0)
  const islands = []
  const cuts = []
  for (const l of letters) {
    if (l.ch === ' ') continue
    for (const s of glyphShapes('plate', l.ch, 0, sx)) {
      const { shape, holes } = s.extractPoints(10)
      const move = (pts) => pts.map((p) => p.clone().set(p.x + l.x + padX, p.y + padY))
      const outer = move(shape)
      const inner = holes.map(move)
      slab.holes.push(new Path().setFromPoints(outer))
      inner.forEach((h) => islands.push(new Shape().setFromPoints(h)))
      cuts.push({ ch: l.ch, outer, inner })
    }
  }
  return { slab, islands, cuts, width, height }
}
