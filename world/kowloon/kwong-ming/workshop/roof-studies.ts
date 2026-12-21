import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { block, line, mottled, stick, vec } from './roof-kit'

// Rooftop and roadside things studied from reference photographs. Each stands on y = 0 and faces +Z.
// Copies no pixels.

const iron = () => mottled(11, '#2b2a28', '#0e0d0c', '#6d5a46', { size: 128, roughness: .55, metalness: .6 })

// P49: a lashed stand of leaning poles crowded with yagi aerials, mesh reflectors and slack cable.
export function aerialMasts(seed = 49) {
  const all = new T.Group(), r = random(seed), dark = iron()
  const alloy = mottled(12, '#c8cacc', '#7a7d82', '#f4f6f8', { size: 128, roughness: .4, metalness: .75 })
  const wire = new T.MeshStandardMaterial({ color: '#17181a', roughness: .6 })
  const heads: T.Vector3[] = []
  // Two poles knocked far off true, crossing the rest.
  stick(all, vec(-1.3, 0, .3), vec(.5, 4.6, 0), .04, dark, 8)
  stick(all, vec(1.2, 0, -.2), vec(.1, 3.9, .2), .035, dark, 8)
  function yagi(at: T.Vector3, long: number, yaw: number, tilt: number) {
    const a = new T.Group()
    stick(a, vec(-long / 2, 0, 0), vec(long / 2, 0, 0), .014, alloy)
    const count = 7 + Math.floor(r() * 6)
    for (let i = 0; i < count; i++) {
      const x = -long / 2 + i / (count - 1) * long, h = .14 + .1 * (1 - i / count)
      stick(a, vec(x, 0, -h), vec(x, 0, h), .011, alloy, 5)
      if (i % 2) stick(a, vec(x, -h * .5, 0), vec(x, h * .5, 0), .006, alloy, 4)
    }
    a.position.copy(at); a.rotation.set(.45 + (r() - .5) * .8, yaw, tilt)
    all.add(a)
  }
  function grid(at: T.Vector3, w: number, h: number, yaw: number) {
    const a = new T.Group()
    for (let i = 0; i <= 8; i++) stick(a, vec(-w / 2, -h / 2 + i / 8 * h, 0), vec(w / 2, -h / 2 + i / 8 * h, 0), .005, alloy, 4)
    for (const x of [-w / 2, 0, w / 2]) stick(a, vec(x, -h / 2, 0), vec(x, h / 2, 0), .008, alloy, 4)
    a.position.copy(at); a.rotation.y = yaw
    all.add(a)
  }
  for (const [x, lean, tall] of [[-.75, .5, 4.9], [-.25, .25, 5.4], [.25, -.2, 4.4], [.6, .1, 5.6], [1.05, -.35, 3.6], [-1.25, .2, 4.2]]) {
    const foot = vec(x, 0, (r() - .5) * .7), head = vec(x + lean, tall, foot.z + (r() - .5) * .4)
    stick(all, foot, head, .045, dark, 8)
    heads.push(head)
    for (let k = 0; k < 6; k++) {
      const t = 1 - k * (.08 + r() * .06), at = foot.clone().lerp(head, t)
      yagi(at, .8 + r() * 1.1, (r() - .5) * 2, (r() - .5) * .9)
      block(all, at.x, at.y - .12, at.z + .04, .09, .13, .06, dark)
    }
    if (r() > .35) grid(foot.clone().lerp(head, .55 + r() * .3).add(vec(.2, 0, .1)), .5 + r() * .3, .35 + r() * .2, (r() - .5) * .9)
    // Braces cross from pole to pole.
    for (let k = 0; k < 3; k++) stick(all, foot.clone().lerp(head, r() * .7), vec(x + (r() - .5) * 1.1, r() * tall * .8, (r() - .5) * .5), .008, dark, 5)
  }
  for (const [x, y, long, yaw, tilt] of [[-1, 5.5, 2.1, .2, .3], [.3, 5.9, 2.4, -.3, -.15], [1.1, 5.1, 1.7, .5, .45], [-.3, 4.8, 1.9, -.8, -.4]] as const) yagi(vec(x, y, .2), long, yaw, tilt)
  for (const [x, y, long, yaw, tilt] of [[-1.3, 4.6, 1.6, 0, .1], [1.3, 4.2, 1.5, .1, -.2], [-1.2, 3, 1.3, -.1, .35], [1.2, 2.4, 1.2, .2, .15]] as const) {
    yagi(vec(x, y, .5), long, yaw, tilt)
    stick(all, vec(0, y - .5, 0), vec(x, y, .5), .018, dark)
  }
  for (let i = 0; i < 46; i++) {
    const at = heads[i % heads.length].clone()
    at.y *= .25 + r() * .7
    at.x += (r() - .5) * .9
    if (i % 2) yagi(at, .3 + r() * .4, (r() - .5) * 3, (r() - .5) * 1.4)
    else {
      const coil = new T.Mesh(new T.TorusGeometry(.07 + r() * .09, .008, 5, 16), wire)
      coil.position.copy(at); coil.rotation.set(r() * 2, r() * 3, r())
      all.add(coil)
      block(all, at.x + .1, at.y, at.z, .07, .1, .05, alloy)
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = heads[i % heads.length].clone().multiplyScalar(1)
    a.y *= .45 + r() * .55
    line(all, a, i % 3 ? heads[(i + 3) % heads.length].clone().setY(r() * 4.5) : vec((r() - .5) * 4.6, r() * .4, (r() - .5) * 1.6), r() * .35, i % 4 ? .006 : .011, wire)
  }
  for (const [x0, y0, x1, y1, sag] of [[-1.4, 3.4, 1.3, 2.6, 1.1], [-.9, 2.2, 1.4, 3.8, .7], [-1.4, 1.6, .6, 2.9, .9]])
    for (let i = 0; i < 4; i++) line(all, vec(x0, y0 + i * .05, .4), vec(x1, y1 - i * .04, .4), sag + i * .07, .009, wire)
  return all
}

// Splits every triangle in four, twice, so a flat outline can take folds.
function subdivide(flat: T.BufferGeometry) {
  let tri: T.Vector3[] = []
  const g = flat.toNonIndexed(), p = g.attributes.position
  for (let i = 0; i < p.count; i++) tri.push(new T.Vector3().fromBufferAttribute(p, i))
  for (let pass = 0; pass < 3; pass++) {
    const next: T.Vector3[] = []
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]]
      const ab = a.clone().lerp(b, .5), bc = b.clone().lerp(c, .5), ca = c.clone().lerp(a, .5)
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
    }
    tri = next
  }
  const made = new T.BufferGeometry().setFromPoints(tri)
  made.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(tri.length * 2), 2))
  return mergeVertices(made)
}

// A hung garment: an outline cut from cloth, rippled, with its own weave and hem.
function garment(shape: T.Shape, tone: string, hem: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 9; i++) {
      const x = r() * 256, g = c.createLinearGradient(x - 22, 0, x + 22, 0)
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, i % 2 ? 'rgba(40,26,30,.22)' : 'rgba(255,250,240,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g; c.fillRect(x - 22, 0, 44, 256)
    }
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = i % 2 ? 'rgba(50,30,36,.07)' : 'rgba(255,248,238,.07)'; c.lineWidth = 9 + r() * 16
      c.beginPath(); c.moveTo(r() * 256, 0); c.quadraticCurveTo(r() * 256, 90 + r() * 90, r() * 256, 256); c.stroke()
    }
    for (let i = 0; i < 6000; i++) { c.fillStyle = i % 2 ? '#0000001c' : '#ffffff1c'; c.fillRect(r() * 256, r() * 256, 2, 1) }
  })
  const geo = subdivide(new T.ShapeGeometry(shape, 24))
  geo.computeBoundingBox()
  const box = geo.boundingBox!, p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getX(i) - box.min.x) / (box.max.x - box.min.x), (p.getY(i) - box.min.y) / (box.max.y - box.min.y))
    p.setZ(i, (Math.sin(p.getX(i) * 27 + p.getY(i) * 7) * .05 + Math.sin(p.getX(i) * 11 - p.getY(i) * 13) * .03) * Math.min(1, -p.getY(i) * 3))
  }
  geo.computeVertexNormals()
  const all = new T.Group()
  all.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12, transparent: true, opacity: .95 })))
  const edge = shape.getPoints(24).map(q => vec(q.x, q.y, Math.sin(q.x * 27 + q.y * 7) * .05 * Math.min(1, -q.y * 3) + .004))
  const trim = new T.MeshStandardMaterial({ color: hem, roughness: .8 })
  all.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, true, 'catmullrom', .02), 200, .006, 4, true), trim))
  return all
}

const path = (start: [number, number], steps: number[][]) => {
  const s = new T.Shape()
  s.moveTo(...start)
  for (const [x, y, cx, cy] of steps) cx === undefined ? s.lineTo(x, y) : s.quadraticCurveTo(cx, cy!, x, y)
  return s
}

// P54: a singlet and two pairs of briefs pegged on a line, with slack lines running behind.
export function washingLine() {
  const all = new T.Group()
  const wire = new T.MeshStandardMaterial({ color: '#4a4448', roughness: .7 })
  const peg = mottled(21, '#8a6a48', '#4a3420', '#c8a878', { size: 64 })
  const shirt = path([-.28, 0], [[-.16, -.05], [.06, -.14, -.05, -.17], [.24, .02, .13, -.08], [.3, -.14], [.26, -.2], [.34, -.69, .22, -.45], [.12, -.66, .23, -.64], [-.27, -.68, -.06, -.75], [-.21, -.3, -.24, -.52], [-.34, -.16, -.24, -.24], [-.28, 0]])
  const briefs = () => path([-.21, 0], [[.21, 0, 0, -.07], [.17, -.17, .25, -.08], [.07, -.34, .1, -.24], [-.05, -.35, .01, -.39], [-.18, -.18, -.1, -.25], [-.21, 0, -.23, -.08]])
  // Waistband and leg seams of the two briefs.
  const seam = new T.MeshStandardMaterial({ color: '#ece4d6', roughness: .8 })
  for (const [x, y] of [[.1, 1.67], [.61, 1.66]]) {
    line(all, vec(x - .2, y - .045, .045), vec(x + .2, y - .045, .045), .03, .006, seam)
    for (const s of [-1, 1]) line(all, vec(x + s * .185, y - .15, .05), vec(x + s * .035, y - .31, .05), -.02, .006, seam)
  }
  const hang = (piece: T.Object3D, x: number, y: number, pegs: number[][]) => {
    piece.position.set(x, y, 0)
    all.add(piece)
    for (const [dx, dy] of pegs) block(all, x + dx, y + dy + .02, .012, .024, .09, .03, peg)
  }
  hang(garment(shirt, '#b9ab9c', '#8d8076', 31), -.56, 1.72, [[-.26, 0], [.24, .02]])
  hang(garment(briefs(), '#b8782e', '#e8ddc8', 32), .1, 1.67, [[-.19, 0], [.19, 0]])
  hang(garment(briefs(), '#c4bfbc', '#e6e2de', 33), .61, 1.66, [[-.19, 0], [.19, 0]])
  line(all, vec(-1.1, 1.76, 0), vec(1.1, 1.67, 0), .03, .005, wire)
  const boom = iron()
  for (const [x, y, z, long, tilt] of [[.75, 1.86, -.2, .55, .28], [.45, 1.2, -.5, .5, -.9]]) {
    const a = new T.Group()
    stick(a, vec(-long / 2, 0, 0), vec(long / 2, 0, 0), .009, boom)
    for (let i = 0; i < 9; i++) stick(a, vec(-long / 2 + i / 8 * long, -.08, 0), vec(-long / 2 + i / 8 * long, .08, 0), .004, boom, 4)
    a.position.set(x, y, z); a.rotation.z = tilt
    all.add(a)
  }
  for (const [y, z, sag] of [[1.55, -.3, .06], [1.4, -.5, .04], [1.2, -.6, .09], [1.02, -.2, .05]]) line(all, vec(-1.1, y + .05, z), vec(1.1, y - .03, z), sag, .004, wire)
  const dark = iron()
  stick(all, vec(-1.02, 0, -.1), vec(-.96, 2.1, -.1), .025, dark)
  for (let i = 0; i < 6; i++) stick(all, vec(-1.14, 1.05 + i * .17, -.1), vec(-.86, 1.1 + i * .17, -.1), .008, dark)
  stick(all, vec(1.04, 0, -.1), vec(1.04, 1.8, -.1), .02, dark)
  return all
}

// P51: a rendered roof hut with black runs, a slab roof, a lit green window, two steps and litter,
// between a low parapet with a welded cage and a tall wet wall.
export function roofHut() {
  const all = new T.Group(), r = random(51)
  const render = mottled(511, '#6e7274', '#101211', '#a4a8a4', { blots: 620, runs: 36 })
  const wet = mottled(512, '#2e3132', '#060707', '#686c68', { blots: 620, runs: 40 })
  const green = mottled(513, '#1e3a34', '#0b1815', '#4a6a60', { size: 128, roughness: .5 })
  const dark = iron()
  // Wall round the opening, x -1.2..1.2, opening -.45..0.75 by .85..2.2.
  block(all, -.825, 1.35, 0, .75, 2.7, .2, render)
  block(all, .975, 1.35, 0, .45, 2.7, .2, render)
  block(all, .15, .425, 0, 1.2, .85, .2, render)
  block(all, .15, 2.55, 0, 1.2, .3, .2, render)
  block(all, 0, 2.82, .1, 2.75, .24, .7, wet)
  for (const s of [-1.1, 1.1]) block(all, s, 1.35, -.55, .2, 2.7, .9, render)
  // Black mould creeping up from the deck and down from the slab.
  const mould = canvasMap(256, 128, c => {
    const s = random(517)
    for (let i = 0; i < 700; i++) {
      const x = s() * 256, y = i % 3 ? 128 - s() * s() * 70 : s() * s() * 40, rad = 2 + s() * s() * 16
      const g = c.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, '#060807c0'); g.addColorStop(1, '#06080700')
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
  })
  const stain = new T.MeshStandardMaterial({ map: mould, transparent: true, depthWrite: false, roughness: .9 })
  for (const [x, w] of [[-.825, .75], [.975, .45], [.15, 1.2]]) {
    const face = new T.Mesh(new T.PlaneGeometry(w, w === 1.2 ? .85 : 2.7), stain)
    face.position.set(x, w === 1.2 ? .425 : 1.35, .103)
    all.add(face)
  }
  // Cracks and patched render across the front.
  const crack = new T.MeshStandardMaterial({ color: '#141615', roughness: .9 })
  for (let i = 0; i < 16; i++) {
    let at = vec(i % 2 ? -1.15 + r() * .65 : .8 + r() * .38, .3 + r() * 2.3, .108)
    for (let k = 0; k < 4; k++) {
      const to = vec(at.x + (r() - .5) * .13, at.y - r() * .17, .108)
      stick(all, at, to, .0035, crack, 4)
      at = to
    }
  }
  // Lit room behind the window.
  const room = new T.MeshStandardMaterial({ color: '#2a6a68', emissive: '#4fc4bc', emissiveIntensity: .75, roughness: .9 })
  block(all, -.12, 1.5, -.5, .72, 1.4, .02, room)
  const cloth = new T.Mesh(new T.PlaneGeometry(.34, .5), new T.MeshStandardMaterial({ color: '#c8d4ce', roughness: .9, side: T.DoubleSide }))
  cloth.position.set(-.08, 1.98, -.3); cloth.rotation.z = .7
  all.add(cloth)
  const tub = new T.Mesh(new T.CylinderGeometry(.17, .14, .28, 20), mottled(514, '#b8501c', '#5a220a', '#e88a40', { size: 64, roughness: .4 }))
  tub.position.set(-.02, 1.02, -.3)
  const disc = new T.Mesh(new T.TorusGeometry(.11, .022, 8, 24), new T.MeshStandardMaterial({ color: '#c8ccc8', roughness: .3, metalness: .7 }))
  disc.position.set(-.04, 1.45, -.45)
  all.add(tub, disc)
  block(all, .15, 2.28, .1, 1.24, .2, .06, green)
  block(all, .51, 1.52, .09, .5, 1.34, .04, green)
  for (const y of [.88, 1.82, 2.17]) block(all, .15, y, .12, 1.22, .06, .05, green)
  for (const x of [-.45, -.3, .24, .75]) block(all, x, 1.52, .12, .05, 1.34, .05, green)
  for (const y of [1.2, 1.55]) block(all, -.12, y, .1, .7, .012, .012, dark)
  block(all, -.8, 1.95, .11, .26, .13, .012, dark)
  // Side window.
  block(all, 1.32, 1.6, -.3, .26, 1.1, .04, new T.MeshStandardMaterial({ color: '#1d4038', emissive: '#4a9a7c', emissiveIntensity: .35 }))
  for (const y of [1.05, 1.6, 2.15]) block(all, 1.32, y, -.27, .3, .045, .03, green)
  for (const x of [1.19, 1.32, 1.45]) block(all, x, 1.6, -.27, .025, 1.1, .03, green)
  // Steps.
  block(all, .48, .13, .45, .8, .26, .62, wet)
  block(all, .42, .36, .3, .72, .2, .34, wet)
  // Parapet and welded cage to the left, walls to the right.
  block(all, -2.0, .55, .35, 1.6, 1.1, .22, wet)
  for (let i = 0; i <= 10; i++) stick(all, vec(-2.8 + i * .16, 1.1, .35), vec(-2.8 + i * .16, 2.05, .35), .014, dark)
  for (const y of [1.3, 1.62, 2.02]) stick(all, vec(-2.85, y, .36), vec(-1.2, y, .36), .018, dark)
  block(all, -2.35, 1.45, .2, .36, .55, .05, mottled(515, '#7a2a18', '#300e06', '#a8482c', { size: 64 }))
  block(all, -1.98, 1.42, .18, .22, .45, .04, mottled(516, '#c4c0b8', '#76726a', '#ece8e0', { size: 64 }))
  block(all, 1.72, .55, -.2, .95, 1.1, .2, wet)
  block(all, 1.8, 1.0, -.9, 1.0, 2.0, .2, wet)
  block(all, 2.6, 1.15, .2, .2, 2.3, 1.5, wet)
  // Aerial frames on the slab.
  for (let i = 0; i <= 13; i++) {
    const x = -1.3 + i * .2 + (r() - .5) * .05
    stick(all, vec(x, 2.9, -.3), vec(x + (r() - .5) * .15, 4.1 + r() * .7, -.3), .016, dark, 5)
  }
  for (const y of [3.15, 3.45, 3.75]) stick(all, vec(-1.35, y, -.29), vec(1.35, y + (r() - .5) * .08, -.29), .012, dark, 5)
  const wire = new T.MeshStandardMaterial({ color: '#0e0e10', roughness: .6 })
  for (let i = 0; i < 60; i++) line(all, vec(-2.9 + r() * .8, .9 + r() * 1.4, .5), vec(-.9 + r() * 2.4, 2.9 + r() * 1.1, -.2), .06, .005, wire)
  line(all, vec(-2.9, 2.2, .55), vec(2.6, 2.15, .55), .05, .006, new T.MeshStandardMaterial({ color: '#7a1c1c' }))
  // Sodden litter and a brown jar.
  const tones = ['#8a7a58', '#b4b0a4', '#3a3830', '#6a5a3c', '#20201c'].map((t, i) => mottled(520 + i, t, '#14120e', '#a8a290', { size: 64 }))
  for (let i = 0; i < 90; i++) {
    const bit = block(all, .9 + r() * 1.5 - (i % 4 ? 0 : 1.9), .015 + r() * .03, .35 + r() * .7, .03 + r() * .16, .008 + r() * .02, .03 + r() * .1, tones[i % 5])
    bit.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5)
  }
  const jar = new T.Mesh(new T.SphereGeometry(.22, 20, 14).scale(1, 1.1, 1), mottled(530, '#9a8660', '#46381e', '#c4b088', { size: 128, roughness: .35 }))
  jar.position.set(2.15, .24, .6)
  const rim = new T.Mesh(new T.TorusGeometry(.12, .025, 8, 20).rotateX(Math.PI / 2), dark)
  rim.position.set(2.15, .47, .6)
  all.add(jar, rim)
  return all
}

// P52: two slatted shade frames on teal posts, washing cords, potted plants and stone benches.
export function pergola(leaves = 170) {
  const all = new T.Group(), r = random(52)
  const teal = mottled(52, '#4f8a86', '#22403e', '#8ab8b0', { size: 128, roughness: .55 })
  const slat = mottled(53, '#2c4250', '#101c24', '#4c6a7a', { size: 128, roughness: .6 })
  const stone = mottled(54, '#8f9092', '#484a4c', '#c0c2c2', { runs: 20 })
  for (const [x, back, front] of [[-2.3, -1.3, .5], [-.2, -1.3, .5], [.95, -1.7, .1], [2.55, -1.7, .1], [2.9, .3, .9]]) {
    for (const z of [back, front]) {
      stick(all, vec(x, 0, z), vec(x, 2.1, z), .065, teal, 10)
      const foot = new T.Mesh(new T.SphereGeometry(.11, 14, 8, 0, 7, 0, 1.6), stone)
      foot.position.set(x, 0, z)
      all.add(foot)
    }
    stick(all, vec(x, 2.1, back - .2), vec(x, 2.1, front + .2), .035, teal)
  }
  for (const [from, to, z0, z1] of [[-2.6, .2, -1.55, -.15], [.75, 3.15, -2, -.45]]) {
    for (let x = from; x <= to; x += .2) block(all, x, 2.18, (z0 + z1) / 2, .11, .05, z1 - z0, slat).rotation.y = .12
    for (const z of [z0 + .08, z1 - .08]) block(all, (from + to) / 2, 2.13, z, to - from + .1, .06, .07, teal)
  }
  const cord = new T.MeshStandardMaterial({ color: '#dcdcd6', roughness: .7, emissive: '#303030' })
  for (const [a, b] of [[[-2.3, 1.7, .5], [-.2, 1.65, .5]], [[-.2, 1.65, .5], [2.55, 1.5, .1]], [[-2.3, 1.25, .5], [-.2, 1.2, .5]], [[-.2, 1.3, .5], [-2.6, -.1, 1.6]], [[2.55, 1.4, .1], [-.4, .2, 1.7]], [[2.9, 1.5, .9], [.4, .35, 1.8]], [[2.55, 1.9, .1], [3.3, 1.7, 1]]])
    line(all, vec(...a as [number, number, number]), vec(...b as [number, number, number]), .08, .014, cord)
  for (const [x, z, yaw] of [[-.95, 1.35, 0], [2.1, -.1, 1.45]]) {
    const seat = new T.Group()
    block(seat, 0, .46, 0, 1.3, .09, .36, stone)
    for (const s of [-.45, .45]) block(seat, s, .21, 0, .14, .42, .3, stone)
    seat.position.set(x, 0, z); seat.rotation.y = yaw
    all.add(seat)
  }
  block(all, .25, -.06, -.3, 6.3, .12, 4.2, mottled(59, '#55575e', '#23252a', '#8a8c92', { size: 256 }))
  block(all, -2.8, .45, -.6, .16, .9, 3.2, stone)
  block(all, 3.3, .45, -.6, .16, .9, 3.2, stone)
  block(all, 0, .45, -2.15, 6.2, .9, .16, stone)
  for (const x of [-2.8, 3.3]) block(all, x, .93, -.6, .24, .07, 3.3, stone)
  block(all, 0, .93, -2.15, 6.3, .07, .24, stone)
  const creeper = mottled(591, '#22381e', '#081006', '#5a7a44', { size: 64 })
  const tip = new T.SphereGeometry(.06, 7, 5).scale(1, .5, .3)
  for (let i = 0; i < 700; i++) {
    const x = -2.9 + r() * 6.1, m = new T.Mesh(tip, creeper)
    m.position.set(x, .9 - r() * r() * .7 + Math.sin(x * 3) * .07, -2.05 + r() * .06)
    m.rotation.set(r(), r(), r() * 6)
    all.add(m)
  }
  for (const [x, y, z] of [[-2.3, 1.7, .5], [-.2, 1.65, .5], [-2.3, 1.25, .5], [-.2, 1.3, .5], [2.55, 1.5, .1], [2.9, 1.5, .9]]) {
    for (const lift of [0, .035, .07]) {
      const knot = new T.Mesh(new T.TorusGeometry(.075, .012, 6, 14).rotateX(Math.PI / 2), cord)
      knot.position.set(x, y - lift, z)
      all.add(knot)
    }
    line(all, vec(x + .06, y, z), vec(x + .12, y - .45, z + .05), -.03, .007, cord)
  }
  for (const [x, y, z, tone] of [[-1.5, 1.64, .5, '#c8c4bc'], [1.3, 1.53, .3, '#5a6a8a']] as const) {
    const cloth = new T.Mesh(new T.PlaneGeometry(.34, .5, 8, 6), mottled(593 + Math.round(x), tone, '#2a2c34', '#ffffff', { size: 64 }))
    ;(cloth.material as T.MeshStandardMaterial).side = T.DoubleSide
    const at = cloth.geometry.attributes.position
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 30) * .025)
    cloth.geometry.computeVertexNormals()
    cloth.position.set(x, y - .26, z)
    all.add(cloth)
  }
  const pot = mottled(55, '#7a6a5c', '#3a2e24', '#a89886', { size: 64 })
  const leaf = [['#3c5a32', 0], ['#587a3c', 1], ['#2a4228', 2]].map(([t, i]) => mottled(56 + (i as number), t as string, '#101a0e', '#88a060', { size: 64 }))
  const blade = new T.SphereGeometry(.07, 8, 6).scale(1, .18, .5)
  for (const [x, z] of [[-2.35, .1], [-2.4, -.5], [-1.85, -1.75], [-1.3, -1.8], [-.6, -1.75], [1.6, -1.8], [2.6, -1.75], [2.95, -1.1], [2.9, -.3], [-1.75, -.9], [.35, -1.8], [-2.55, .7], [-2.5, -1.15], [-1, -1.4], [2.2, -1.35], [3, .35], [.9, -1.75]]) {
    const body = new T.Mesh(new T.CylinderGeometry(.17, .12, .3, 14), pot)
    body.position.set(x, .15, z)
    if (Math.round(x * 7 + z * 11) % 3 === 0) { body.material = mottled(592, '#d8d8d0', '#8a9098', '#ffffff', { size: 64, roughness: .35 }); body.scale.set(1.25, 1.2, 1.25) }
    all.add(body)
    const high = .5 + r() * .75
    stick(all, vec(x, .25, z), vec(x, high, z), .012, pot)
    for (let i = 0; i < leaves; i++) {
      const m = new T.Mesh(blade, leaf[i % 3]), a = r() * 6.3, far = Math.sqrt(r()) * .3
      m.position.set(x + Math.cos(a) * far, high + (r() - .55) * .5, z + Math.sin(a) * far)
      m.rotation.set(r() - .5, r() * 6, r() - .5)
      all.add(m)
    }
  }
  return all
}

// P57 (a cutaway drawing of the City): a red and white sunshade among the pots on a roof.
export function parasol({ deck: withRoof = true } = {}) {
  const all = new T.Group(), r = random(57)
  const cloth = canvasMap(256, 64, c => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ece6da' : '#a81e48'; c.fillRect(i * 32, 0, 32, 64) }
    for (let i = 0; i < 900; i++) { c.fillStyle = '#3a101822'; c.fillRect(r() * 256, r() * 64, 2, 2) }
  })
  const dome = new T.ConeGeometry(.95, .42, 8, 3, true), p = dome.attributes.position
  // Bulge the gores so the canopy reads as stretched cloth over ribs.
  for (let i = 0; i < p.count; i++) {
    const t = .5 - p.getY(i) / .42
    p.setY(i, p.getY(i) + Math.sin(t * Math.PI) * .17)
  }
  dome.computeVertexNormals()
  const top = new T.Group()
  top.add(new T.Mesh(dome, new T.MeshStandardMaterial({ map: cloth, roughness: .8, side: T.DoubleSide, flatShading: true })))
  top.add(new T.LineSegments(new T.EdgesGeometry(dome, 20), new T.LineBasicMaterial({ color: '#4a1020' })))
  top.position.y = 2.05
  top.scale.set(.86, 1.1, .86)
  top.rotation.set(.45, 0, .16)
  all.add(top)
  const dark = iron()
  stick(all, vec(.06, 0, -.1), vec(-.02, 2.3, 0), .022, dark)
  const base = new T.Mesh(new T.CylinderGeometry(.22, .25, .09, 18), mottled(58, '#8f9092', '#484a4c', '#c0c2c2', { size: 64 }))
  base.position.set(.06, .045, -.1)
  all.add(base)
  if (withRoof) drawnRoof(all)
  return all
}

// The roof corner of the drawing, with its washing and figures.
function drawnRoof(all: T.Group) {
  // Washing and two small figures, as the cutaway draws on its roofs.
  const extras = new T.Group()
  const skin = mottled(575, '#e8c0a0', '#a8785a', '#f8e0cc', { size: 32 })
  const tones = ['#d86a78', '#6a98c8', '#e8e4dc', '#88b070'].map((t, i) => mottled(576 + i, t, '#404048', '#ffffff', { size: 32 }))
  stick(extras, vec(-1.9, .75, .2), vec(-.5, .75, -1.1), .012, skin)
  for (let i = 0; i < 4; i++) block(extras, -1.75 + i * .34, .55, .06 - i * .31, .24, .34, .02, tones[i]).rotation.y = .75
  for (const [i, [x, z]] of [[-.6, .7], [-.3, .85]].entries()) {
    block(extras, x, .28, z, .17, .56, .11, tones[i + 1])
    const head = new T.Mesh(new T.SphereGeometry(.09, 12, 8), skin)
    head.position.set(x, .66, z)
    extras.add(head)
  }
  extras.rotation.y = -.6
  all.add(extras)
  // The corner of roof it stands on: a pale deck with a pink rendered edge, a low rail, a hutch and pots.
  const deck = mottled(571, '#c6c8c4', '#8a8e8a', '#e8eae4', { size: 256 })
  const pink = mottled(572, '#c89a96', '#8a5e5a', '#e8c4be', { size: 128 })
  const roofBit = new T.Group()
  block(roofBit, 0, -.12, 0, 4.2, .24, 3, deck)
  block(roofBit, 0, -.72, 0, 4.1, .96, 2.9, pink)
  const rail = mottled(573, '#5a6468', '#22282a', '#98a4a8', { size: 64 })
  for (const z of [1.45, -1.45]) {
    block(roofBit, 0, .08, z, 4.2, .16, .1, deck)
    stick(roofBit, vec(-2.05, .55, z), vec(2.05, .55, z), .025, rail)
    for (let x = -2.05; x <= 2.1; x += .41) stick(roofBit, vec(x, 0, z), vec(x, .55, z), .02, rail)
  }
  block(roofBit, 1.35, .35, -.5, .9, .7, .8, deck)
  block(roofBit, 1.35, .28, -.09, .26, .5, .02, rail)
  const tank = new T.Mesh(new T.CylinderGeometry(.25, .25, .42, 16), mottled(579, '#8aa8b8', '#44606e', '#c8dce4', { size: 64 }))
  tank.position.set(-1.45, .22, -.8)
  roofBit.add(tank)
  for (let x = -1.8; x < 0; x += .3) block(roofBit, x, .16, -1.3, .22, .2, .16, mottled(580, '#7aa858', '#36561e', '#c0dc90', { size: 32 }))
  for (let x = -1.9; x < 2; x += .55) block(roofBit, x, -.6, 1.47, .24, .4, .02, rail)
  block(roofBit, 1.35, .74, -.5, 1, .08, .9, pink)
  for (const [x, z] of [[-1.5, .9], [-1.2, 1.1], [.9, 1]]) {
    const bush = new T.Mesh(new T.IcosahedronGeometry(.22, 1), mottled(574, '#6a9a48', '#2e4a1e', '#b0d080', { size: 64 }))
    bush.position.set(x, .2, z)
    roofBit.add(bush)
  }
  for (const x of [-1.7, 1.8]) { stick(roofBit, vec(x, 0, -1), vec(x, 1.6, -1), .02, rail); stick(roofBit, vec(x - .3, 1.55, -1), vec(x + .3, 1.55, -1), .012, rail) }
  const ink = new T.LineBasicMaterial({ color: '#3a3a40' })
  for (const o of [...roofBit.children]) if (o instanceof T.Mesh && o.geometry.type === 'BoxGeometry') {
    const edges = new T.LineSegments(new T.EdgesGeometry(o.geometry), ink)
    edges.position.copy(o.position)
    roofBit.add(edges)
  }
  roofBit.rotation.y = -.6
  all.add(roofBit)
}

// P02: the road's swan-neck lamps, a tapered post curving over to a cobra head.
export function streetLamp(height = 8) {
  const all = new T.Group()
  const steel = mottled(2, '#8c9096', '#474a50', '#c4c8cc', { size: 128, roughness: .45, metalness: .7 })
  const paleHead = mottled(3, '#b4b8bc', '#6c7074', '#e4e8ec', { size: 64, roughness: .35, metalness: .6 })
  const post = new T.Mesh(new T.CylinderGeometry(.11, .17, height * .72, 14), steel)
  post.position.y = height * .36
  const neck = new T.CubicBezierCurve3(vec(0, height * .72, 0), vec(-.05, height * .97, 0), vec(-.75, height * 1.09, 0), vec(-1.85, height * .945, 0))
  all.add(post, new T.Mesh(new T.TubeGeometry(neck, 40, .13, 12), steel))
  // A soft halo about the lit lens, as the tube shows in the night view.
  const halo = canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    g.addColorStop(0, '#ffffffff'); g.addColorStop(.25, '#f8faffe8'); g.addColorStop(.5, '#e8ecff50'); g.addColorStop(1, '#e8ecff00')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  })
  const glow = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
  glow.position.set(-2.1, height * .93, .1)
  glow.scale.setScalar(2.1)
  all.add(glow)
  for (const turn of [0, 1.05, 2.1]) {
    const ray = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: turn + .3 }))
    ray.position.copy(glow.position)
    ray.scale.set(2.6, .1, 1)
    all.add(ray)
  }
  const collar = new T.Mesh(new T.CylinderGeometry(.16, .18, .5, 12), steel)
  collar.position.y = .25
  const head = new T.Mesh(new T.SphereGeometry(.28, 20, 12).scale(1.8, .65, .95), paleHead)
  head.position.set(-2.06, height * .95, 0)
  head.rotation.z = .1
  const lens = new T.Mesh(new T.SphereGeometry(.17, 16, 8, 0, 7, 1.6, 1.6).scale(1.6, 1, .95), new T.MeshStandardMaterial({ color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 2.4 }))
  lens.position.set(-2.1, height * .945, 0)
  // Clamp bands up the post and the glass bowl hung under the head.
  for (const at of [.22, .48, .7]) {
    const band = new T.Mesh(new T.CylinderGeometry(.17 - at * .06, .17 - at * .06, .09, 14), steel)
    band.position.y = height * at
    all.add(band)
  }
  const bowl = new T.Mesh(new T.SphereGeometry(.19, 16, 10, 0, 7, 1.57, 1.6).scale(1.5, 1.15, 1), new T.MeshStandardMaterial({ color: '#e8f0ff', emissive: '#d8e4ff', emissiveIntensity: 1.4, roughness: .15 }))
  bowl.position.set(-2.12, height * .94, 0)
  all.add(collar, head, lens, bowl)
  return all
}
