// Everything that hangs on the corridor walls, painted from the artwork and set in the site's own type.
const RED = '#e50914'
const make = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  return [c, g]
}
const cover = (g, img, x, y, w, h, fx = 0.5, fy = 0.5, zoom = 1) => {
  const s = Math.max(w / img.width, h / img.height) * zoom
  const dw = img.width * s
  const dh = img.height * s
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  g.drawImage(img, x + (w - dw) * fx, y + (h - dh) * fy, dw, dh)
  g.restore()
}
const type = (g, text, x, y, size, color, face = 'League Gothic', align = 'left') => {
  g.font = `${size}px "${face}"`
  g.fillStyle = color
  g.textAlign = align
  g.textBaseline = 'alphabetic'
  g.fillText(text, x, y)
}
const wash = (g, w, h, a, b) => {
  const k = g.createLinearGradient(0, 0, w, h)
  k.addColorStop(0, a)
  k.addColorStop(1, b)
  g.fillStyle = k
  g.fillRect(0, 0, w, h)
}
const words = (lines, w, h, bg, fg, size) => {
  const [c, g] = make(w, h)
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  lines.forEach((l, i) => type(g, l, w * 0.07, h * 0.16 + size * 0.86 * (i + 0.7), size, fg))
  return c
}
const picture = (img, w, h, bg, fx = 0.62, zoom = 1, fy = 0.5) => {
  const [c, g] = make(w, h)
  if (Array.isArray(bg)) wash(g, w, h, ...bg)
  else {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
  }
  cover(g, img, 0, 0, w, h, fx, fy, zoom)
  return c
}

export function paintPosters(im) {
  // left wall, seen end to end as the camera passes: the words first, then the face
  const [long, l] = make(2048, 553)
  wash(l, 2048, 553, '#d0081a', '#b0040f')
  type(l, 'BUILDING', 360, 196, 158, '#f4f1ec')
  type(l, 'INTELLIGENT', 360, 338, 158, '#f4f1ec')
  type(l, 'SYSTEMS.', 360, 480, 158, '#f4f1ec')
  // stretched along the wall, because it is only ever seen at a steep angle
  l.drawImage(im['me-phone'], 0, 60, im['me-phone'].width, im['me-phone'].width * 0.94, 1010, 0, 1010, 553)

  // the wall the camera flies towards
  const [end, e] = make(1536, 900)
  e.fillStyle = '#0a0809'
  e.fillRect(0, 0, 1536, 900)
  type(e, 'PORTFOLIO', 40, 376, 326, RED, 'Anton')
  type(e, 'I’M', 46, 482, 88, '#fff')
  type(e, 'KABISH.', 46, 640, 158, '#fff', 'Anton')
  type(e, 'AI & ML ENGINEER', 50, 724, 72, RED)
  const mw = 560
  e.drawImage(im['me-m'], 610, 900 - (mw * im['me-m'].height) / im['me-m'].width + 118, mw, (mw * im['me-m'].height) / im['me-m'].width)
  e.fillStyle = '#0a0809'
  e.fillRect(1166, 380, 370, 520)
  const fade = e.createLinearGradient(1010, 0, 1168, 0)
  fade.addColorStop(0, 'rgba(10,8,9,0)')
  fade.addColorStop(1, 'rgba(10,8,9,1)')
  e.fillStyle = fade
  e.fillRect(1010, 260, 158, 640)

  const [face, f] = make(512, 1000)
  f.fillStyle = '#080607'
  f.fillRect(0, 0, 512, 1000)
  cover(f, im['me-red'], 0, 0, 512, 1000, 0.98, 0.06, 1.12)

  return {
    long,
    end,
    face,
    mic: picture(im['p3-m'], 512, 1000, ['#c9c6c2', '#8f8b88'], 0.44, 1.05),
    walls: [
      picture(im['p1-m'], 768, 512, '#0a0809', 0.6, 1.1, 0.2),
      words(['AGENTIC', 'AI'], 768, 512, RED, '#fff', 250),
      picture(im.eyes, 768, 512, '#0a0809', 0.55),
      picture(im['p2-m'], 768, 512, '#d30a14', 0.5, 1.05),
      words(['MACHINE', 'LEARNING'], 768, 512, '#0a0809', RED, 235),
      picture(im.boom, 768, 512, RED, 0.72),
      picture(im['p5-m'], 768, 512, '#0a0809', 0.55, 1.25, 0.6),
      words(['LARGE', 'LANGUAGE', 'MODELS'], 768, 512, '#e9e6e2', '#0a0809', 178),
      picture(im.zap, 768, 512, RED, 0.5),
      picture(im['p6-m'], 768, 512, '#d30a14', 0.4, 1.05),
      picture(im.ship, 768, 512, RED, 0.45),
    ],
    floors: {
      K: picture(im.ship, 640, 800, RED, 0.47),
      A: picture(im['p4-m'], 640, 800, '#0a0809', 0.42),
      B: picture(im.clack, 640, 800, RED, 0.62),
      I: picture(im.eyes, 640, 800, '#0a0809', 0.72),
      S: picture(im['p6-m'], 640, 800, '#d30a14', 0.42),
      H: picture(im['me-m'], 640, 800, ['#e50914', '#a3040f'], 1, 1.18, 0.06),
    },
  }
}

// CLACK! ZAP! SHIP!
export function paintWord(text) {
  const [m, mg] = make(8, 8)
  mg.font = '300px Anton'
  const w = Math.ceil(mg.measureText(text).width) + 150
  const [c, g] = make(w, 470)
  g.translate(62, 352)
  g.transform(1, -0.05, -0.1, 1, 0, 0)
  g.font = '300px Anton'
  g.lineJoin = 'round'
  g.fillStyle = '#b3000c'
  for (let i = 26; i > 0; i -= 1.5) g.fillText(text, i, i)
  g.lineWidth = 17
  g.strokeStyle = '#0b0509'
  g.strokeText(text, 0, 0)
  const k = g.createLinearGradient(0, -260, 0, 0)
  k.addColorStop(0, '#ffe45c')
  k.addColorStop(1, '#ffbf1c')
  g.fillStyle = k
  g.fillText(text, 0, 0)
  m.width = 0
  return c
}
