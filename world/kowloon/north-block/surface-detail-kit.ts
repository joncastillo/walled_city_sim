import * as T from 'three'
import { random } from '../../../engine/objects'

// Canvas finishes for surface-detail.ts. All wear is drawn here; no photo pixels.
const painted = new Map<string, T.CanvasTexture>()
function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  // Three paintings of each finish are enough, and spare the upload.
  seed %= 3
  const cached = painted.get(w + 'x' + h + ':' + seed)
  if (cached) return cached
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!, random(seed + 1))
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  painted.set(w + 'x' + h + ':' + seed, map)
  return map
}

// Speckle, rain runs, rust and a dirty splashed foot.
function age(c: CanvasRenderingContext2D, r: () => number, rust: number) {
  const { width: w, height: h } = c.canvas
  for (let i = 0; i < w * h / 40; i++) {
    c.fillStyle = r() < .5 ? 'rgba(20,16,10,.16)' : 'rgba(210,200,175,.07)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 3)
  }
  for (let i = 0; i < rust; i++) {
    const x = r() * w, y = r() < .5 ? h * (.7 + r() * .3) : r() * h, len = 20 + r() * h * .25
    const run = c.createLinearGradient(0, y, 0, y + len)
    run.addColorStop(0, 'rgba(112,54,22,.62)')
    run.addColorStop(1, 'rgba(112,54,22,0)')
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * 5, len)
  }
  const foot = c.createLinearGradient(0, h * .72, 0, h)
  foot.addColorStop(0, 'rgba(24,18,10,0)')
  foot.addColorStop(1, 'rgba(24,18,10,.7)')
  c.fillStyle = foot
  c.fillRect(0, h * .72, w, h * .28)
}

const lit = (map: T.Texture, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ map, roughness: .8, ...o })
function box(g: T.Group, m: T.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const mesh = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m)
  mesh.position.set(x, y, z)
  g.add(mesh)
}

// Folding steel door: real pleats under a pierced vent panel (P10). Local +z faces the lane.
export function concertina(w: number, h: number, seed: number) {
  const g = new T.Group(), top = .4, body = h - top, folds = 10
  const paint = ['#5d665f', '#6c6a5e', '#4f5a5c'][seed % 3]
  const face = canvas(256, 512, (c, r) => {
    c.fillStyle = paint
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < folds; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,240,.08)'; c.fillRect(i * 25.6, 0, 25.6, 512) }
    age(c, r, 40)
  }, seed)
  const pleats = new T.PlaneGeometry(w, body, folds, 1), at = pleats.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, (i % (folds + 1)) % 2 ? .035 : .006)
  const flat = pleats.toNonIndexed()
  flat.computeVertexNormals()
  const sheet = new T.Mesh(flat, lit(face, { metalness: .25, roughness: .6 }))
  sheet.position.y = -top / 2
  g.add(sheet)
  const vent = canvas(512, 224, (c, r) => {
    c.fillStyle = paint
    c.fillRect(0, 0, 512, 224)
    for (let k = 0; k < 4; k++) {
      const x = 64 + k * 128
      c.strokeStyle = 'rgba(0,0,0,.45)'
      c.lineWidth = 6
      c.strokeRect(x - 56, 16, 112, 192)
      c.fillStyle = '#0b0c0b'
      for (const y of [62, 112, 162]) for (let p = 0; p < 4; p++) { c.beginPath(); c.ellipse(x + Math.cos(p * Math.PI / 2) * 18, y + Math.sin(p * Math.PI / 2) * 18, p % 2 ? 7 : 12, p % 2 ? 12 : 7, 0, 0, 7); c.fill() }
      for (const y of [37, 87, 137, 187]) for (const dx of [-38, 38]) { c.beginPath(); c.arc(x + dx, y, 7, 0, 7); c.fill() }
    }
    age(c, r, 26)
  }, seed + 5)
  const panel = new T.Mesh(new T.PlaneGeometry(w, top), lit(vent))
  panel.position.set(0, h / 2 - top / 2, .03)
  g.add(panel)
  const iron = new T.MeshStandardMaterial({ color: '#34332d', roughness: .55, metalness: .4 })
  for (const s of [-1, 1]) box(g, iron, s * (w / 2 + .02), 0, .025, .04, h, .05)
  for (const y of [h / 2 + .02, h / 2 - top, -h / 2 + .02]) box(g, iron, 0, y, .03, w + .08, .045, .06)
  box(g, iron, .03, -.05, .055, .05, .13, .025) // hasp
  return g
}

// Plaster fallen away to the undercoat and brick, with a broken lit edge (P34).
export function flaked(w: number, h: number, seed: number) {
  const map = canvas(384, 448, (c, r) => {
    const blob = (x: number, y: number, rad: number) => {
      const pts = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, d = rad * (.86 + r() * .22); return [x + Math.cos(a) * d, y + Math.sin(a) * d * (.7 + r() * .15)] })
      const path = new Path2D()
      pts.forEach(([px, py], i) => i ? path.lineTo(px, py) : path.moveTo(px, py))
      path.closePath()
      return path
    }
    for (let k = 0; k < 9; k++) {
      const big = k < 3, rad = big ? 50 + r() * 50 : 8 + r() * 22, x = 110 + r() * 164, y = 120 + r() * 230, path = blob(x, y, rad)
      c.save()
      c.translate(0, -3)
      c.fillStyle = 'rgba(232,222,196,.5)' // the lifted paint edge
      c.fill(path)
      c.restore()
      c.fillStyle = ['#6f6656', '#7d705c', '#5e584c'][k % 3]
      c.fill(path)
      c.save()
      c.clip(path)
      for (let i = 0; i < rad * 14; i++) { c.fillStyle = r() < .6 ? 'rgba(30,24,16,.35)' : 'rgba(190,175,145,.3)'; c.fillRect(x - rad * 1.2 + r() * rad * 2.4, y - rad + r() * rad * 2, 1 + r() * 3, 1 + r() * 3) }
      if (big && r() < .65) for (let row = 0; row < 5; row++) for (let n = 0; n < 4; n++) { c.fillStyle = ['#7c4632', '#8a5740', '#69402f'][Math.floor(r() * 3)]; c.fillRect(x - 70 + n * 44 + (row % 2) * 22, y - 20 + row * 17, 40, 13) }
      c.strokeStyle = 'rgba(18,13,8,.4)' // shadow under the upper lip
      c.lineWidth = 5
      c.translate(0, 3)
      c.stroke(path)
      c.restore()
    }
    c.strokeStyle = 'rgba(35,28,18,.55)'
    for (let k = 0; k < 7; k++) {
      let x = 120 + r() * 144, y = 110 + r() * 220
      c.lineWidth = .7 + r()
      c.beginPath()
      c.moveTo(x, y)
      for (let i = 0; i < 9; i++) c.lineTo(x += (r() - .5) * 22, y += r() * 16 - 4)
      c.stroke()
    }
  }, seed)
  const patch = new T.Mesh(new T.PlaneGeometry(w, h), lit(map, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .95 }))
  patch.position.z = .002
  const g = new T.Group()
  g.add(patch)
  return g
}

// Painted panel door over a worn concrete step (study-10).
export function oldDoor(w: number, h: number, seed: number) {
  const g = new T.Group(), paint = ['#9b998a', '#71857a', '#8a6f55'][seed % 3]
  const map = canvas(224, 544, (c, r) => {
    c.fillStyle = paint
    c.fillRect(0, 0, 224, 544)
    for (const [y, ph] of [[26, 190], [244, 130], [400, 112]]) for (const [dy, tone] of [[0, 'rgba(0,0,0,.4)'], [4, 'rgba(255,250,230,.2)']] as const) { c.strokeStyle = tone; c.lineWidth = 4; c.strokeRect(24 + dy, y + dy, 176 - dy, ph - dy) }
    // Hands have rubbed the paint dark round the lock.
    const hand = c.createRadialGradient(182, 280, 4, 182, 280, 60)
    hand.addColorStop(0, 'rgba(35,25,14,.6)')
    hand.addColorStop(1, 'rgba(35,25,14,0)')
    c.fillStyle = hand
    c.fillRect(110, 210, 114, 140)
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? 'rgba(75,55,35,.6)' : 'rgba(205,196,170,.4)'; c.fillRect(r() * 224, 544 - r() * r() * 300, 1 + r() * 7, 1 + r() * 4) }
    age(c, r, 14)
  }, seed)
  const wood = lit(map)
  box(g, wood, 0, .03, .012, w - .1, h - .1, .025)
  const frame = new T.MeshStandardMaterial({ color: '#4a4033', roughness: .85 })
  for (const s of [-1, 1]) box(g, frame, s * (w / 2 - .025), .02, .03, .055, h - .04, .06)
  box(g, frame, 0, h / 2 - .02, .03, w, .055, .06)
  box(g, new T.MeshStandardMaterial({ color: '#6d685c', roughness: .7 }), 0, -h / 2 + .04, .06, w + .08, .09, .13)
  box(g, new T.MeshStandardMaterial({ color: '#8d7a4c', roughness: .35, metalness: .7 }), w / 2 - .15, -.05, .045, .045, .09, .04)
  return g
}

// Rusted chequer plate in a wet seam (study-0). Lies flat, long side down the lane.
export function drain(w: number, l: number, seed: number) {
  const map = canvas(192, 352, (c, r) => {
    const wet = c.createRadialGradient(96, 176, 40, 96, 176, 176)
    wet.addColorStop(0, 'rgba(12,14,13,.8)')
    wet.addColorStop(1, 'rgba(12,14,13,0)')
    c.fillStyle = wet
    c.fillRect(0, 0, 192, 352)
    c.fillStyle = '#454039'
    c.fillRect(32, 56, 128, 240)
    c.strokeStyle = '#111210'
    c.lineWidth = 6
    c.strokeRect(32, 56, 128, 240)
    for (let y = 70; y < 282; y += 22) for (let x = 46; x < 150; x += 22) {
      const turn = (x + y) / 22 % 2 < 1
      c.fillStyle = 'rgba(165,155,135,.6)'
      c.fillRect(x, y, turn ? 14 : 4, turn ? 4 : 14)
    }
    c.fillStyle = '#0a0b0a'
    for (const y of [64, 280]) c.fillRect(78, y, 36, 8)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .6 ? 'rgba(115,60,25,.4)' : 'rgba(10,8,5,.4)'; c.fillRect(34 + r() * 122, 58 + r() * 232, 1 + r() * 4, 1 + r() * 4) }
  }, seed)
  const mesh = new T.Mesh(new T.PlaneGeometry(w * 1.5, l * 1.45), lit(map, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, roughness: .3, metalness: .35 }))
  mesh.rotation.x = -Math.PI / 2
  const g = new T.Group()
  g.add(mesh)
  return g
}

const iron = () => new T.MeshStandardMaterial({ color: '#3a3833', roughness: .6, metalness: .45 })
function bar(g: T.Group, m: T.Material, x: number, y: number, z: number, long: number, turn: number, thick = .014) {
  const mesh = new T.Mesh(new T.BoxGeometry(long, thick, thick), m)
  mesh.position.set(x, y, z)
  mesh.rotation.z = turn
  g.add(mesh)
}
function panel(g: T.Group, w: number, h: number, map: T.Texture, z: number, o: T.MeshStandardMaterialParameters = {}) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), lit(map, o))
  mesh.position.z = z
  g.add(mesh)
}
const dirty = (w: number, h: number, paint: string, rust: number, seed: number) => canvas(w, h, (c, r) => { c.fillStyle = paint; c.fillRect(0, 0, w, h); age(c, r, rust) }, seed)

// Diamond lattice gate over a dark doorway, with a lock (P40).
export function lattice(w: number, h: number, seed: number) {
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#6b7068', roughness: .5, metalness: .4 })
  panel(g, w, h, dirty(64, 128, '#0c0d0c', 0, seed), .002)
  const cell = .14
  for (let x = -w / 2 + cell / 2; x < w / 2; x += cell) for (let y = -h / 2 + cell; y < h / 2 - cell / 2; y += cell * 2) {
    for (const [dx, dy, a] of [[-.25, .5, .9], [.25, .5, -.9], [-.25, -.5, -.9], [.25, -.5, .9]]) bar(g, m, x + dx * cell, y + dy * cell, .03, cell * 1.3, a * 1.1, .012)
  }
  for (const s of [-1, 1]) box(g, m, s * w / 2, 0, .03, .045, h, .05)
  for (const y of [-h / 2 + .03, 0, h / 2 - .03]) box(g, m, 0, y, .03, w, .035, .045)
  box(g, new T.MeshStandardMaterial({ color: '#8a6a32', roughness: .4, metalness: .7 }), 0, -.08, .065, .07, .09, .035)
  return g
}

// Rusted roller shutter with its hood and side runners (P04).
export function shutter(w: number, h: number, seed: number) {
  const g = new T.Group(), rows = 30
  const paint = ['#6f7470', '#5f6a62', '#77705f'][seed % 3]
  const map = canvas(256, 512, (c, r) => {
    c.fillStyle = paint
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < rows; i++) { c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, i * 512 / rows, 256, 3); c.fillStyle = 'rgba(255,255,240,.1)'; c.fillRect(0, i * 512 / rows + 4, 256, 4) }
    age(c, r, 30)
  }, seed)
  panel(g, w, h, map, .012, { metalness: .3, roughness: .6 })
  const m = iron()
  for (const s of [-1, 1]) box(g, m, s * (w / 2 + .015), -.06, .025, .035, h - .12, .05)
  box(g, m, 0, h / 2 - .07, .05, w + .08, .15, .1)
  box(g, m, 0, -h / 2 + .06, .025, w, .07, .03)
  return g
}

// Barred window: grimy glass behind square bars on a sill (P48).
export function barred(w: number, h: number, seed: number) {
  const g = new T.Group(), m = iron()
  const glass = canvas(192, 192, (c, r) => {
    c.fillStyle = '#1b2422'
    c.fillRect(0, 0, 192, 192)
    c.fillStyle = 'rgba(150,165,150,.28)'
    for (const [x, y] of [[8, 8], [100, 8], [8, 100]]) c.fillRect(x, y, 84, 84)
    age(c, r, 8)
  }, seed)
  panel(g, w, h, glass, .004, { roughness: .25 })
  for (let k = 0; k <= 6; k++) box(g, m, -w / 2 + k * w / 6, 0, .06, .016, h, .016)
  for (const y of [-h / 2, -h / 6, h / 6, h / 2]) box(g, m, 0, y, .065, w + .03, .022, .022)
  box(g, new T.MeshStandardMaterial({ color: '#5c584d', roughness: .85 }), 0, -h / 2 - .035, .05, w + .12, .06, .11)
  return g
}

// Household letter boxes beside a doorway (P10).
export function letterboxes(w: number, h: number, seed: number) {
  const g = new T.Group(), r = random(seed + 9)
  const skin = lit(dirty(96, 128, '#7b7f78', 12, seed), { metalness: .35, roughness: .55 })
  for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
    const x = (col - .5) * w / 2, y = (1 - row) * h / 3 + (r() - .5) * .02
    box(g, skin, x, y, .035, w / 2 - .025, h / 3 - .035, .07)
    box(g, iron(), x, y + .035, .072, w / 3, .016, .006)
  }
  return g
}

// Ribbed sheet door on a timber frame, hasp and padlock (P34).
export function sheetDoor(w: number, h: number, seed: number) {
  const g = new T.Group(), ribs = 11
  const skin = lit(dirty(192, 448, ['#77807c', '#6d6455', '#56645e'][seed % 3], 34, seed), { metalness: .35, roughness: .55 })
  box(g, skin, 0, 0, .012, w - .08, h - .06, .02)
  for (let i = 0; i < ribs; i++) box(g, skin, -w / 2 + .08 + i * (w - .16) / (ribs - 1), 0, .028, .022, h - .08, .016)
  const wood = new T.MeshStandardMaterial({ color: '#3f362a', roughness: .9 })
  for (const s of [-1, 1]) box(g, wood, s * (w / 2 - .025), 0, .03, .06, h, .06)
  box(g, wood, 0, h / 2 - .03, .03, w, .065, .06)
  box(g, iron(), w / 2 - .14, -.02, .045, .11, .03, .015)
  box(g, iron(), w / 2 - .14, -.07, .05, .055, .065, .03)
  return g
}
