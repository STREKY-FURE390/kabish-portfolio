import {
  BufferAttribute,
  BufferGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  LinearSRGBColorSpace,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  ShapeUtils,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { cutPlate, glyphShapes, layout, measure } from './shapes.js'
import { paintPosters, paintWord } from './posters.js'
import * as M from './materials.js'
import { CUE, MELT, PANELS } from './cues.js'
import { clamp, curve, inCubic, inOut, lerp, outBack, outCubic, outQuart, smooth, span } from './ease.js'

const DEPTH = 0.27 // how far the nameplate stands off the wall
const PLATE = { sx: 1.2, track: 0.07, padX: 0.17, padY: 0.1375 }
const ART = 1920 / 804
const SCREEN = { x0: 0.158, x1: 0.842, y0: 0.085, y1: 0.735 } // the monitor's glass, as fractions of its picture
const END_ASPECT = 1536 / 900

const texture = (source, mips = false, anisotropy = 1) => {
  const t = new Texture(source)
  t.generateMipmaps = mips
  t.minFilter = mips ? LinearMipmapLinearFilter : LinearFilter
  t.anisotropy = anisotropy
  t.needsUpdate = true
  return t
}

// Soft shadow of any path, drawn once on a small canvas.
function shadow(draw, w, h, scale, blur) {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * scale)
  c.height = Math.ceil(h * scale)
  const g = c.getContext('2d')
  g.shadowColor = '#000'
  g.shadowBlur = blur * scale
  g.shadowOffsetX = 9000
  g.setTransform(scale, 0, 0, -scale, -9000, c.height)
  g.beginPath()
  draw(g)
  g.fill('evenodd')
  return texture(c)
}
const trace = (g, pts, dx, dy) => {
  pts.forEach((p, i) => (i ? g.lineTo(p.x + dx, p.y + dy) : g.moveTo(p.x + dx, p.y + dy)))
  g.closePath()
}

// Split an outline into wall panels wherever it turns a corner or has curved far enough.
function facesOf(points, hole) {
  let p = points.filter((v, i) => v.distanceToSquared(points[(i + 1) % points.length]) > 1e-9)
  if (ShapeUtils.area(p) > 0 === hole) p = [...p].reverse()
  const n = p.length
  const dir = (i) => Math.atan2(p[(i + 1) % n].y - p[i].y, p[(i + 1) % n].x - p[i].x)
  const turn = (i) => Math.atan2(Math.sin(dir(i) - dir((i + n - 1) % n)), Math.cos(dir(i) - dir((i + n - 1) % n)))
  let start = 0
  while (start < n && Math.abs(turn(start)) < 0.5) start++
  start %= n
  const faces = []
  let face = [p[start]]
  let bent = 0
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n
    if (k) {
      const a = turn(i)
      if (Math.abs(a) > 0.5 || Math.abs(bent + a) > 0.9) {
        faces.push(face)
        face = [p[i]]
        bent = 0
      } else bent += a
    }
    face.push(p[(i + 1) % n])
  }
  faces.push(face)
  return faces
}

const lengths = (pts) => pts.reduce((s, p, i) => (i ? [...s, s[i - 1] + p.distanceTo(pts[i - 1])] : [0]), [])

function slice(pts, s, a, b) {
  const at = (d) => {
    let i = 1
    while (i < s.length - 1 && s[i] < d) i++
    return pts[i - 1].clone().lerp(pts[i], (d - s[i - 1]) / (s[i] - s[i - 1] || 1))
  }
  return [at(a), ...pts.filter((_, i) => s[i] > a + 1e-4 && s[i] < b - 1e-4), at(b)]
}

class WallMesh {
  pos = []
  nor = []
  uv = []
  idx = []
  // u runs left to right for someone standing inside the letter and looking at the wall
  add(pts, aspect, fromLeft) {
    const s = lengths(pts)
    const L = s[s.length - 1]
    const F = L / DEPTH
    const su = F > aspect ? 1 : F / aspect
    const sv = F > aspect ? aspect / F : 1
    const base = this.pos.length / 3
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      const d = b.clone().sub(a).normalize()
      const q = 1 - s[i] / L
      for (const z of [0, 1]) {
        this.pos.push(p.x, p.y, z)
        this.nor.push(-d.y, d.x, 0)
        if (fromLeft) this.uv.push((q * F) / aspect, z)
        else this.uv.push(0.5 + (q - 0.5) * su, 0.5 + (z - 0.5) * sv)
      }
      if (i) this.idx.push(base + i * 2 - 2, base + i * 2, base + i * 2 - 1, base + i * 2, base + i * 2 + 1, base + i * 2 - 1)
    })
  }
  geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2))
    g.setIndex(this.idx)
    return g
  }
}

export class Stage {
  constructor(canvas, { mobile = false } = {}) {
    this.mobile = mobile
    const r = (this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }))
    r.outputColorSpace = LinearSRGBColorSpace
    r.autoClear = false
    r.setClearColor(0x050406, 1)
    this.aniso = Math.min(8, r.capabilities.getMaxAnisotropy())
    this.scene = new Scene()
    this.camera = new PerspectiveCamera(50, 1.6, 0.05, 60)
    this.flat = new Scene()
    this.lens = new OrthographicCamera(-1, 1, 1, -1, -10, 10)
    this.pointer = new Vector2()
    this.quality = 1
    this.glow = {
      uAmb: { value: 0 },
      uEnd: { value: 1 },
      uDrain: { value: 0 },
      uPic: { value: 0 },
      uPoster: { value: 0 },
      uEndPos: { value: new Vector3() },
    }
    this.buildSet()
    this.name = this.buildWord('KABISH', { sx: 1, track: 0.05 })
    this.role = this.buildWord('AI & ML ENGINEER', { sx: 1, track: 0.05 })
    this.plateSize = cutPlate('KABISH', PLATE)
    this.portfolioWidth = measure('title', 'PORTFOLIO', 0.03, 0.93)
    this.t = 0
    this.exit = 0
  }

  // Everything that only the opening needs.
  loadFilm(images) {
    this.images = images
    this.buildPlate()
    this.portfolio = this.buildWord('PORTFOLIO', { sx: 0.93, track: 0.03 })
    this.buildComic()
  }

  // --- the set -----------------------------------------------------------
  buildSet() {
    this.wall = new Mesh(new PlaneGeometry(160, 90), M.wallMaterial())
    this.wall.position.z = -0.004
    this.scene.add(this.wall)
  }

  buildPlate() {
    const plate = (this.plate = cutPlate('KABISH', PLATE))
    const group = (this.plateGroup = new Group())
    const body = (this.plateBody = new Group())
    body.scale.z = DEPTH
    group.add(body)
    const metal = M.metalMaterial({ box: [0, plate.height] })
    const top = new Mesh(new ShapeGeometry([plate.slab, ...plate.islands]), metal)
    top.position.z = 1
    const rim = new WallMesh()
    const o = [new Vector2(0, 0), new Vector2(0, plate.height), new Vector2(plate.width, plate.height), new Vector2(plate.width, 0)]
    o.forEach((p, i) => rim.add([p, o[(i + 1) % 4]], 1))
    body.add(top, new Mesh(rim.geometry(), metal))

    const art = paintPosters(this.images)
    const tex = (c) => texture(c, true, this.aniso)
    const end = tex(art.end)
    const walls = art.walls.map(tex)
    const special = { long: [tex(art.long), 2048 / 553], face: [tex(art.face), 0.512], mic: [tex(art.mic), 0.512], end: [end, END_ASPECT] }

    const b = plate.cuts.find((c) => c.ch === 'B')
    const bx = Math.min(...b.outer.map((p) => p.x))
    const by = Math.max(...b.outer.map((p) => p.y))
    this.stem = { x: bx + 0.1176, y: PLATE.padY, top: by }
    this.glow.uEndPos.value.set(bx + 0.13, by - 0.01, DEPTH * 0.5)

    const buckets = new Map()
    const put = (key, pts, aspect, left) => {
      if (!buckets.has(key)) buckets.set(key, new WallMesh())
      buckets.get(key).add(pts, aspect, left)
    }
    let turnstile = 0
    for (const cut of plate.cuts) {
      ;[cut.outer, ...cut.inner].forEach((outline, k) => {
        for (const pts of facesOf(outline, k > 0)) {
          const s = lengths(pts)
          const L = s[s.length - 1]
          if (cut.ch === 'B' && k === 0 && pts.every((p) => Math.abs(p.x - bx) < 0.002)) {
            put('long', pts, special.long[1])
            continue
          }
          if (cut.ch === 'B' && k === 0 && pts.some((p) => p.x - bx < 0.01) && pts.every((p) => p.y > by - 0.12)) {
            put('end', pts, END_ASPECT, true)
            continue
          }
          const lowest = Math.min(...outline.map((p) => p.y))
          if (cut.ch === 'B' && k > 0 && L < 0.32 && pts.some((p) => p.y < lowest + 0.004) && pts.some((p) => p.x < bx + 0.26)) {
            const near = lowest < PLATE.padY + 0.4
            put(near ? 'face' : 'mic', pts, 0.512)
            continue
          }
          const n = Math.max(1, Math.round(L / DEPTH / 1.9))
          for (let i = 0; i < n; i++) put(turnstile++ % walls.length, slice(pts, s, (L * i) / n, (L * (i + 1)) / n), 1.5)
        }
      })
    }
    this.posterMeshes = []
    for (const [key, wall] of buckets) {
      const material = key === 'end' ? M.endMaterial(end, this.glow) : M.posterMaterial(typeof key === 'number' ? walls[key] : special[key][0], this.glow)
      const mesh = new Mesh(wall.geometry(), material)
      body.add(mesh)
      this.posterMeshes.push(mesh)
    }

    this.floors = plate.cuts.map((cut) => {
      const shape = new Shape(cut.outer)
      shape.holes = cut.inner.map((h) => new Shape(h))
      const geo = new ShapeGeometry(shape)
      geo.computeBoundingBox()
      const { min, max } = geo.boundingBox
      const w = max.x - min.x
      const h = max.y - min.y
      const a = w / h / 0.8
      const pos = geo.attributes.position
      const uv = geo.attributes.uv
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) - min.x) / w
        const v = (pos.getY(i) - min.y) / h
        uv.setXY(i, a > 1 ? u : 0.5 + (u - 0.5) * a, a > 1 ? 0.5 + (v - 0.5) / a : v)
      }
      const mat = M.floorMaterial(tex(art.floors[cut.ch]), cut.ch === 'B' ? end : null, this.glow)
      mat.uniforms.uEndBox.value.set(bx, DEPTH * END_ASPECT, by)
      mat.uniforms.uDepth.value = DEPTH
      const mesh = new Mesh(geo, mat)
      mesh.position.z = 0.012
      group.add(mesh)
      return mesh
    })

    const pad = 0.3
    const W = plate.width + pad * 2
    const H = plate.height + pad * 2
    const map = shadow(
      (g) => {
        trace(g, [new Vector2(0, 0), new Vector2(plate.width, 0), new Vector2(plate.width, plate.height), new Vector2(0, plate.height)], pad, pad)
        plate.cuts.forEach((c) => [c.outer, ...c.inner].forEach((o2) => trace(g, o2, pad, pad)))
      },
      W,
      H,
      120,
      0.11,
    )
    this.plateShadow = new Mesh(new PlaneGeometry(W, H), M.shadowMaterial(map))
    this.plateShadow.position.set(plate.width / 2 + 0.15, plate.height / 2 - 0.19, 0.006)
    group.add(this.plateShadow)
    this.scene.add(group)
  }

  buildWord(text, { sx, track }) {
    const group = new Group()
    const material = M.metalMaterial({ streak: 0.8, box: [-0.02, 1.02] })
    material.uniforms.uLight = { value: 1 }
    const letters = []
    const cells = layout('title', text, track, sx)
    for (const { ch, x, w } of cells) {
      if (ch === ' ') continue
      const shapes = glyphShapes('title', ch, x, sx)
      const geo = new ExtrudeGeometry(shapes, { depth: 1, curveSegments: 9, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.0075, bevelOffset: -0.0075, bevelSegments: 1 })
      const mesh = new Mesh(geo, material)
      const cx = x + w / 2
      mesh.position.x = -cx
      const pivot = new Group()
      pivot.position.x = cx
      pivot.add(mesh)
      const pad = 0.26
      const map = shadow(
        (g) =>
          shapes.forEach((s) => {
            const { shape, holes } = s.extractPoints(6)
            ;[shape, ...holes].forEach((p) => trace(g, p, pad - x, pad))
          }),
        w + pad * 2,
        1 + pad * 2,
        96,
        0.09,
      )
      const cast = new Mesh(new PlaneGeometry(w + pad * 2, 1 + pad * 2), M.shadowMaterial(map))
      cast.renderOrder = -1
      group.add(cast, pivot)
      letters.push({ pivot, mesh, cast, cx, w })
    }
    group.visible = false
    this.scene.add(group)
    // ink edges of the first and last letter, so lines align on what the eye sees
    const ink = (l) => {
      l.mesh.geometry.computeBoundingBox()
      return l.mesh.geometry.boundingBox
    }
    const left = ink(letters[0]).min.x
    const last = cells[cells.length - 1]
    return { group, letters, material, width: last.x + last.w, left, ink: ink(letters[letters.length - 1]).max.x - left, depth: 0.2 }
  }

  // turn 0 = edge-on and hidden, 1 = facing front
  pose(word, i, turn, lift = 0) {
    const l = word.letters[i]
    const on = turn > 0.001
    l.pivot.visible = l.cast.visible = on
    if (!on) return
    const angle = (1 - turn) * -1.75
    l.pivot.rotation.y = angle
    l.pivot.scale.z = word.depth * lerp(0.25, 1, clamp(turn))
    l.pivot.position.z = lift
    const c = Math.max(0.02, Math.cos(angle))
    l.cast.scale.x = lerp(c, 1, 0.15)
    l.cast.position.set(l.cx + 0.075 * word.k, 0.5 - 0.1 * word.k, 0.004)
    l.cast.material.uniforms.uA.value = 0.62 * clamp(turn * 1.4 - 0.3) * (Math.cos(angle) > 0 ? 1 : 0)
  }

  // --- drawn panels --------------------------------------------------------
  buildComic() {
    const im = this.images
    const quad = new PlaneGeometry(1, 1)
    const layer = (mat, order) => {
      const m = new Mesh(quad, mat)
      m.renderOrder = order
      m.frustumCulled = false
      this.flat.add(m)
      return m
    }
    this.panels = {}
    for (const p of PANELS) if (p.k !== 'desk') this.panels[p.k] = texture(im[p.k])
    // the monitor scene flattened, for the melt that leads into it
    const c = document.createElement('canvas')
    c.width = 1920
    c.height = 804
    const g = c.getContext('2d')
    g.fillStyle = '#fffdf5'
    g.fillRect(1920 * SCREEN.x0 - 8, 804 * SCREEN.y0 - 24, 1920 * (SCREEN.x1 - SCREEN.x0) + 16, 804 * (SCREEN.y1 - SCREEN.y0) + 48)
    g.drawImage(im.monitor, 0, 0)
    this.fig = { w: 806 / 1920, h: 682 / 804, x: 0.5, y: 1 - 682 / 804 / 2 + 40 / 804 }
    g.drawImage(im.figure, 960 - 403, 804 - 682 + 40, 806, 682)
    this.panels.desk = texture(c)
    // the same figure thrown out of focus, for when it slides past the lens
    const small = document.createElement('canvas')
    small.width = 260
    small.height = 220
    const sg = small.getContext('2d')
    const TAPS = 40
    sg.globalCompositeOperation = 'lighter'
    sg.globalAlpha = 1 / TAPS
    for (let i = 0; i < TAPS; i++) {
      const r = 13 * Math.sqrt((i + 0.5) / TAPS)
      sg.drawImage(im.figure, 26 + Math.cos(i * 2.4) * r, 22 + Math.sin(i * 2.4) * r, 208, 176)
    }

    this.comic = layer(M.comicMaterial(), 0)
    this.glass = layer(M.screenMaterial(), 1)
    this.monitor = layer(M.flatMaterial(texture(im.monitor)), 2)
    this.figure = layer(M.flatMaterial(texture(im.figure)), 3)
    this.figureBlur = layer(M.flatMaterial(texture(small)), 4)
    this.words = PANELS.filter((p) => p.word).map((p) => {
      const canvas = paintWord(p.word.s)
      const mesh = layer(M.flatMaterial(texture(canvas)), 5)
      return { ...p.word, p, mesh, aspect: canvas.width / canvas.height }
    })
  }

  // --- layout ----------------------------------------------------------------
  resize(w, h, dpr = window.devicePixelRatio || 1) {
    this.w = w
    this.h = h
    this.renderer.setPixelRatio(clamp(Math.min(dpr, this.mobile ? 2 : 1.75) * this.quality, 0.6, 2))
    this.renderer.setSize(w, h, false)
    this.lens.left = -w / 2
    this.lens.right = w / 2
    this.lens.top = h / 2
    this.lens.bottom = -h / 2
    this.lens.updateProjectionMatrix()
    this.camera.aspect = w / h
    const aspect = w / h
    this.tall = aspect < 0.95
    // height of the letterbox bar, as a share of the viewport
    this.bar = this.tall ? clamp((1 - aspect / 0.8) / 2, 0.06, 0.24) : 0.0856
    // the lockup: nameplate and PORTFOLIO side by side, or stacked on a tall screen
    const plate = this.plateSize
    const gap = 0.17
    const k = this.tall ? plate.width / this.portfolioWidth : plate.height
    const width = this.tall ? plate.width : plate.width + gap + this.portfolioWidth * k
    this.center = { x: width / 2, y: this.tall ? (plate.height - k - gap) / 2 : plate.height / 2 }
    if (this.portfolio) {
      const p = this.portfolio
      p.k = k
      p.depth = 0.23
      p.group.scale.set(k, k, 1)
      if (this.tall) p.group.position.set(0, -k - gap, 0)
      else p.group.position.set(plate.width + gap, 0, 0)
    }
    this.fov = 50
    const tan = Math.tan((this.fov * Math.PI) / 360)
    const fit = Math.max(width / (this.tall ? 0.86 : 0.905) / aspect, this.tall ? 0 : 3.6)
    this.dist = fit / (2 * tan) + DEPTH
    this.perPx = (z) => (2 * (this.dist - z) * tan) / h
    if (this.stem) this.path()
  }

  // Title lines and logo take their place from the page layout, in CSS pixels.
  place({ name, role, logo }) {
    const at = (word, box, depth) => {
      word.depth = depth
      const u = this.perPx(depth)
      const s = (box.w * u) / word.ink
      word.k = s
      word.group.scale.set(s, s, 1)
      word.group.position.set(this.center.x + (box.x - this.w / 2) * u - word.left * s, this.center.y + (this.h / 2 - box.y) * u - s, 0)
    }
    at(this.name, name, this.tall ? 0.26 : 0.24)
    at(this.role, role, this.tall ? 0.12 : 0.13)
    const u = this.perPx(0.02)
    this.logo = { s: (logo.w * u) / this.plateSize.width, x: this.center.x + (logo.x - this.w / 2) * u, y: this.center.y + (this.h / 2 - logo.y - logo.h) * u }
  }

  path() {
    const { x, y } = this.stem
    const { center: c, dist } = this
    const k = [
      // t, x, y, z, pitch, yaw, roll, fov
      [5.2, x, y - 0.02, 0.128, 90, 0, 0, 58],
      [6.6, x, y + 0.2, 0.13, 90, 0, 0, 58],
      [8.0, x + 0.004, y + 0.37, 0.142, 89, -1, 0.5, 58],
      [8.8, x + 0.02, y + 0.37, 0.27, 78, -6, 5, 58],
      [9.5, x + 0.07, y + 0.27, 0.5, 60, -12, 9, 58],
      [10.2, x + 0.14, y + 0.1, 0.8, 44, -17, 11, 57],
      [10.9, x + 0.3, y - 0.03, 1.2, 29, -20, 11, 56],
      [11.6, x + 0.85, y + 0.06, 1.8, 17, -19, 10, 54],
      [12.3, lerp(x, c.x, 0.55), y + 0.25, 2.7, 9, -13, 8, 52],
      [13.0, lerp(x, c.x, 0.88), lerp(y + 0.25, c.y, 0.8), lerp(2.7, dist, 0.62), 3, -5, 4, 51],
      [14.0, c.x, c.y, dist, 0, 0, 0, 50],
    ]
    this.cam = [1, 2, 3, 4, 5, 6, 7].map((i) => curve(k.map((r) => [r[0], r[i]])))
  }

  // --- one moment of the film ---------------------------------------------
  // t in seconds; walker = x in px of the person crossing the frame (letters change behind them)
  frame(t, walker = -1e6) {
    this.t = t
    const comic = t < CUE.frameGone
    this.show3d = t > CUE.open[0] - 0.05
    this.showFlat = comic
    if (comic) this.frameComic(t)
    if (this.show3d) this.frameSet(t, walker)
  }

  cover(fx, fy, zoom) {
    const hp = this.h * (1 - 2 * this.bar)
    const a = this.w / hp
    const fu = (a < ART ? a / ART : 1) / zoom
    const fv = (a < ART ? 1 : ART / a) / zoom
    const cu = clamp(fx, fu / 2, 1 - fu / 2)
    const cv = clamp(1 - fy, fv / 2, 1 - fv / 2)
    const sv = (fv * this.h) / hp
    return [fu, sv, cu - fu / 2, cv - sv / 2]
  }

  frameComic(t) {
    const u = this.comic.material.uniforms
    let i = PANELS.length - 1
    while (i > 0 && t < PANELS[i].t - MELT / 2) i--
    const cur = PANELS[i]
    const prev = PANELS[Math.max(0, i - 1)]
    const mix = i === 0 ? 1 : span(t, cur.t - MELT / 2, cur.t + MELT / 2)
    const view = (p, k) => {
      const next = PANELS[PANELS.indexOf(p) + 1]
      const life = span(t, p.t, next ? next.t : p.t + 0.5)
      const punch = p === PANELS[0] ? 1 : 1 + 0.2 * (1 - outQuart(span(t, p.t - MELT / 2, p.t + 0.24)))
      const leave = k ? 1 + 0.34 * inCubic(mix) : 1
      return this.cover(this.tall ? p.n : p.f[0], p.f[1], lerp(p.z[0], p.z[1], smooth(life)) * punch * leave)
    }
    const a = view(prev, mix < 1 && i > 0)
    const b = view(cur, 0)
    u.a.value = this.panels[prev.k]
    u.b.value = this.panels[cur.k]
    u.uA.value = a
    u.uB.value = b
    u.uMix.value = mix
    u.uBlur.value.set(0.34 * smooth(mix), 0.3 * (1 - outCubic(mix)))
    const flash = i ? Math.exp(-(((t - cur.t) / 0.11) ** 2)) : 0
    u.uHeat.value = flash * (cur.heat || 0.12)
    u.uTime.value = t
    u.uFade.value = smooth(span(t, 0, 0.12))
    this.comic.scale.set(this.w, this.h, 1)
    this.comic.visible = t < CUE.desk

    for (const s of this.words) {
      const on = t - s.p.t
      s.mesh.visible = on > 0.03 && on < 0.56 && t < CUE.desk
      if (!s.mesh.visible) continue
      const next = PANELS[PANELS.indexOf(s.p) + 1]
      const m = s.p === cur ? b : a
      const [ix, iy] = this.tall ? [null, s.n[1]] : [s.x, s.y]
      const px = ix === null ? (s.n[0] - 0.5) * this.w : ((ix - m[2]) / m[0] - 0.5) * this.w
      const py = ((1 - iy - m[3]) / m[1] - 0.5) * this.h
      const pop = outBack(span(on, 0.03, 0.2), 2.6)
      const size = Math.min((s.h * this.h) / m[1], (this.w * (this.tall ? 0.78 : 0.42)) / s.aspect) * 1.25
      const gone = span(t, next.t - MELT / 2, next.t)
      const k = size * lerp(1.7, 1, pop) * (1 + 0.5 * gone)
      const shake = Math.exp(-on * 9) * 9
      s.mesh.scale.set(k * s.aspect, k, 1)
      s.mesh.position.set(px + Math.sin(on * 95) * shake, py + Math.cos(on * 81) * shake, 0)
      s.mesh.rotation.z = -s.r + 0.02 * Math.sin(on * 70) * Math.exp(-on * 8)
      s.mesh.material.uniforms.uAlpha.value = span(on, 0.03, 0.07) * (1 - gone)
    }

    // the monitor, in layers: glass, frame, the figure in front of it
    const desk = t >= CUE.desk
    this.glass.visible = this.monitor.visible = this.figure.visible = this.figureBlur.visible = desk
    if (!desk) return
    const push = lerp(1, 1.09, smooth(span(t, CUE.desk, CUE.lean + 0.2))) * lerp(1, this.tall ? 1.7 : 2.7, inOut(span(t, CUE.lean, CUE.frameGone)))
    const focus = lerp(0.5, (SCREEN.y0 + SCREEN.y1) / 2, smooth(span(t, CUE.lean, CUE.open[1])))
    const m = this.cover(0.5, focus, push)
    const sx = this.w / m[0]
    const sy = this.h / m[1]
    const X = (v) => ((v - m[2]) / m[0] - 0.5) * this.w
    const Y = (v) => ((1 - v - m[3]) / m[1] - 0.5) * this.h
    this.monitor.scale.set(sx, sy, 1)
    this.monitor.position.set(X(0.5), Y(0.5), 0)
    this.glass.scale.set(sx * (SCREEN.x1 - SCREEN.x0 + 0.012), sy * (SCREEN.y1 - SCREEN.y0 + 0.05), 1)
    this.glass.position.set(X(0.5), Y((SCREEN.y0 + SCREEN.y1) / 2), 0)
    this.glass.material.uniforms.uOpen.value = smooth(span(t, ...CUE.open))
    const lean = inOut(span(t, CUE.lean - 0.15, CUE.lean + 0.62))
    const fk = 1 + 0.75 * lean
    const f = this.fig
    for (const [mesh, k, al] of [
      [this.figure, 1, 1 - smooth(span(lean, 0.05, 0.4))],
      [this.figureBlur, 1.245, smooth(span(lean, 0.02, 0.32)) * (1 - smooth(span(lean, 0.72, 1)))],
    ]) {
      mesh.scale.set(sx * f.w * fk * k, sy * f.h * fk * k, 1)
      mesh.position.set(X(f.x) - this.w * 0.52 * lean, Y(f.y) - this.h * 0.36 * lean, 0)
      mesh.material.uniforms.uAlpha.value = al
      mesh.visible = al > 0.002
    }
    this.monitor.visible = this.glass.visible = t < CUE.frameGone
  }

  frameSet(t, walker) {
    const { camera, cam, glow, center: c } = this
    const [x, y, z, pitch, yaw, roll, fov] = cam.map((f) => f(t))
    const q = new Quaternion().setFromEuler(new Euler((pitch * Math.PI) / 180, 0, 0))
    q.multiply(new Quaternion().setFromEuler(new Euler(0, (yaw * Math.PI) / 180, (roll * Math.PI) / 180, 'YXZ')))
    camera.position.set(x, y, z)
    camera.quaternion.copy(q)
    camera.fov = this.tall ? lerp(74, 50, smooth(span(t, 10, 14))) : fov
    camera.near = lerp(0.004, 0.2, smooth(span(t, 9, 13)))
    camera.updateProjectionMatrix()

    const red = curve([
      [CUE.red[0], 0],
      [12.45, 0.22],
      [12.8, 0.55],
      [13.15, 0.95],
      [CUE.red[1], 1],
    ])(t)
    M.light.uRedWall.value = red
    M.light.uLight.value = 1
    glow.uAmb.value = lerp(0.13, 1, smooth(span(t, 8.1, 9.5))) * lerp(0.6, 1, smooth(span(t, 5.6, 6.6)))
    glow.uEnd.value = lerp(1, 0.55, smooth(span(t, ...CUE.poster))) * (1 - 0.6 * smooth(span(t, 8.4, 9.6)))
    glow.uPoster.value = smooth(span(t, ...CUE.poster))
    glow.uPic.value = smooth(span(t, 9.9, 10.6))
    glow.uDrain.value = smooth(span(t, ...CUE.drain))
    M.light.uSheen.value = lerp(-1, this.tall ? 7 : 11.5, inOut(span(t, ...CUE.sheen)))
    M.light.uSheenAmt.value = span(t, CUE.sheen[0], CUE.sheen[0] + 0.15) * (1 - span(t, CUE.sheen[1] - 0.1, CUE.sheen[1] + 0.1)) * 0.9

    // nameplate: tilts off the wall, flies up and shrinks into the logo
    const fly = span(t, ...CUE.plate)
    const f = inOut(fly)
    const g = this.plateGroup
    g.visible = t < CUE.plate[1]
    if (g.visible) {
      const arc = Math.sin(Math.PI * fly ** 0.8)
      const s = lerp(1, this.logo?.s ?? 0.1, f)
      const { width: pw, height: ph } = this.plate
      // turns around its own centre, and comes far enough off the wall to clear it
      const turn = new Euler(-0.42 * arc, 0.36 * arc, 0.07 * arc)
      const half = new Vector3((pw / 2) * s, (ph / 2) * s, 0).applyEuler(turn)
      g.scale.setScalar(s)
      g.rotation.copy(turn)
      g.position.set(
        lerp(0, this.logo?.x ?? 0, f) + (pw / 2) * s - half.x,
        lerp(0, this.logo?.y ?? 0, f) + (ph / 2) * s - half.y,
        ((pw / 2) * Math.sin(0.36 * arc) + (ph / 2) * Math.sin(0.42 * arc) + 0.25 * arc) * s - half.z,
      )
      this.plateShadow.material.uniforms.uA.value = 0.66 * (1 - smooth(span(fly, 0, 0.35)))
    }

    // PORTFOLIO waits in the dark, then each letter goes as the person passes in front of it
    const p = this.portfolio
    p.group.visible = t > 10.6 && t < CUE.walk[1] + 0.9
    p.material.uniforms.uLight.value = smooth(span(t, 11.2, 12.6))
    if (p.group.visible) {
      const u = this.perPx(p.depth)
      p.letters.forEach((l, i) => {
        const px = this.w / 2 + (p.group.position.x + l.cx * p.k - c.x) / u
        this.pose(p, i, walker > px ? 0 : 1)
      })
    }

    const swing = (word, i, start) => this.pose(word, i, outBack(span(t, start, start + 0.62), 0.9))
    const on = t > CUE.title - 0.05
    this.name.group.visible = this.role.group.visible = on
    this.name.material.uniforms.uLight.value = this.role.material.uniforms.uLight.value = 1
    if (on) {
      this.name.letters.forEach((_, i) => swing(this.name, i, CUE.title + i * 0.13))
      this.role.letters.forEach((_, i) => swing(this.role, i, CUE.title + 0.12 + i * 0.058))
    }
  }

  // --- after the film: pointer light, and the way out on scroll -----------
  settle(exit = 0) {
    const { camera, center: c, dist, pointer: m } = this
    this.exit = exit
    this.t = CUE.end
    this.show3d = true
    this.showFlat = false
    if (this.portfolio) this.plateGroup.visible = this.portfolio.group.visible = false
    this.name.group.visible = this.role.group.visible = true
    this.name.letters.forEach((_, i) => this.pose(this.name, i, 1))
    this.role.letters.forEach((_, i) => this.pose(this.role, i, 1))
    const e = inOut(exit)
    const n = this.name.group
    const to = { x: n.position.x + this.name.width * this.name.k * 0.42, y: n.position.y + this.name.k * 0.4 }
    camera.position.set(lerp(c.x, to.x, e) + m.x * 0.16 * (1 - e), lerp(c.y, to.y, e) - m.y * 0.1 * (1 - e), lerp(dist, 0.62, e))
    camera.quaternion.setFromEuler(new Euler(0.2 * e + m.y * 0.012, -0.28 * e + m.x * 0.02 * (1 - e), 0.16 * e, 'YXZ'))
    camera.fov = lerp(50, 62, e)
    camera.near = lerp(0.2, 0.02, e)
    camera.updateProjectionMatrix()
    M.light.uPointer.value.copy(m)
    M.light.uSheen.value = lerp(c.x - 3, c.x + 3, m.x * 0.5 + 0.5)
    M.light.uSheenAmt.value = 0.16
    M.light.uRedWall.value = 1 - smooth(span(exit, 0.3, 0.82))
    const dim = 1 - smooth(span(exit, 0.55, 0.98))
    M.light.uLight.value = dim
    this.name.material.uniforms.uLight.value = this.role.material.uniforms.uLight.value = dim
  }

  render() {
    const r = this.renderer
    r.clear()
    if (this.show3d) r.render(this.scene, this.camera)
    if (this.showFlat) r.render(this.flat, this.lens)
  }

  // Upload everything before the first frame, so nothing hitches mid-shot.
  async warm() {
    const all = new Set()
    for (const s of [this.flat, this.scene])
      s.traverse((o) => {
        for (const v of Object.values(o.material?.uniforms ?? {})) if (v.value?.isTexture) all.add(v.value)
      })
    Object.values(this.panels).forEach((t) => all.add(t))
    let n = 0
    for (const t of all) {
      this.renderer.initTexture(t)
      if (++n % 4 === 0) await new Promise((r) => setTimeout(r))
    }
    this.scene.traverse((o) => (o.userData.v = o.visible))
    this.scene.traverse((o) => (o.visible = true))
    this.renderer.compile(this.scene, this.camera)
    this.scene.traverse((o) => (o.visible = o.userData.v))
    this.renderer.compile(this.flat, this.lens)
  }

  // The film's textures are only needed while it plays; the GPU gets them back afterwards.
  rest() {
    if (!this.portfolio) return
    Object.values(this.panels).forEach((t) => t.dispose())
    this.flat.traverse((o) => o.material && o.material.uniforms.map?.value?.dispose())
    this.plateGroup.traverse((o) => o.material && o.material.uniforms.map?.value?.dispose())
  }

  dispose() {
    this.rest()
    for (const s of [this.flat, this.scene])
      s.traverse((o) => {
        o.geometry?.dispose()
        o.material?.uniforms.map?.value?.dispose()
        o.material?.dispose()
      })
    this.renderer.dispose()
  }
}
