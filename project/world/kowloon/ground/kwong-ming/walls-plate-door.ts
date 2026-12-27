import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'
import { pastedPaper } from '../../../../components/signs/pasted-paper'

// The plate door with three flat bars, chalk tally, torn paper and worn step (P25). It faces +z with its back on
// a wall, hinged on its left. Positions are inferred; the chalk number is copied from the photo's door as a plain tally.

// The leaf's own layout in metres: the clear width between the side angles, the bars, and the plate seen between them.
const CLEAR = .855, BARS = [.08, .77, 1.22, 1.7, 2.28], BAR = .048
const PANELS = BARS.slice(1).map((top, i) => [BARS[i] + BAR / 2, top - BAR / 2])
const FOOT = PANELS[0][0], HEAD = PANELS[PANELS.length - 1][1], SKIN = .0255

// Thin plate buckles between its welds: a few shallow hollows and swells, dying away at every edge.
function dent(x: number, y: number) {
  const panel = PANELS.find(([low, high]) => y >= low && y <= high)
  if (!panel) return 0
  const edge = Math.min(1, (CLEAR / 2 - Math.abs(x)) / .08, (y - panel[0]) / .08, (panel[1] - y) / .08)
  const swell = .5 + .27 * Math.sin(x * 11 + y * 4.3) + .23 * Math.sin(y * 13.7 - x * 5.1 + 1.9)
  return Math.max(0, edge) * swell * .0036
}

// A sheet that follows the buckled plate, `lift` in front of it.
function onPlate(x: number, y: number, w: number, h: number, lift: number, material: T.Material) {
  const g = new T.PlaneGeometry(w, h, Math.ceil(w / .025), Math.ceil(h / .025)), at = g.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, dent(at.getX(i) + x, at.getY(i) + y) + lift)
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(x, y, SKIN)
  return m
}

function decal(o: T.Object3D, x: number, y: number, w: number, h: number, px: number, py: number, lift: number, draw: (c: CanvasRenderingContext2D) => void) {
  const material = new T.MeshStandardMaterial({ map: canvasMap(px, py, draw), transparent: true, alphaTest: .04, depthWrite: false, roughness: .95 })
  o.add(onPlate(x, y, w, h, lift, material))
}

// A chalk line through [x, y, ...]: grains scattered across its width, heavier at the sides, skipping on rust.
function chalk(c: CanvasRenderingContext2D, r: () => number, p: number[], wide: number) {
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], len = Math.hypot(dx, dy) || 1
    for (let n = 0; n < wide * len * .5; n++) {
      const t = r(), side = r() < .6 ? (r() < .5 ? -1 : 1) * (.2 + r() * .3) : (r() - .5) * .7
      c.fillStyle = 'rgba(218,218,206,' + (.25 + r() * .65) + ')'
      c.fillRect(p[i] + dx * t - dy / len * side * wide, p[i + 1] + dy * t + dx / len * side * wide, 1 + r() * 2, 1 + r() * 2)
    }
  }
}

// A figure written in one sweep has no corners: each is cut twice over.
function rounded(p: number[]) {
  for (let pass = 0; pass < 2; pass++) {
    const out = [p[0], p[1]]
    for (let i = 0; i + 3 < p.length; i += 2) for (const t of [.25, .75]) out.push(p[i] + (p[i + 2] - p[i]) * t, p[i + 1] + (p[i + 3] - p[i + 1]) * t)
    out.push(p[p.length - 2], p[p.length - 1])
    p = out
  }
  return p
}

// A torn outline round x, y: lobed, then ragged at a finer scale.
function ragged(q: () => number, x: number, y: number, R: number) {
  const n = Math.round(Math.min(60, 14 + R * 2)), a3 = q() * 6.3, a7 = q() * 6.3
  return Array.from({ length: n }, (_, i): [number, number] => {
    const a = i / n * Math.PI * 2, d = R * (1 + .2 * Math.sin(a * 2 + a3) + .1 * Math.sin(a * 5 + a7) + (q() - .5) * .42)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * .8]
  })
}

function trace(c: CanvasRenderingContext2D, edge: [number, number][], dx = 0, dy = 0) {
  c.beginPath()
  for (const [x, y] of edge) c.lineTo(x + dx, y + dy)
  c.closePath()
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, turn = 0) {
  c.fillStyle = fill
  c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); c.fill()
}

const RUST = ['rgba(116,66,36,.75)', 'rgba(72,42,28,.8)', 'rgba(142,92,54,.5)', 'rgba(40,26,20,.65)']

// Loose rust bloom: fine round grains, dense at the heart and thinning out.
function freckle(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, R: number, n = R * 7) {
  for (let k = 0; k < n; k++) {
    const a = q() * 6.3, d = q() * R * 1.5, size = .5 + q() * q() * 1.8
    dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, size, size * (.6 + q() * .5), RUST[k % RUST.length])
  }
}

// A flake of paint gone: the primer shows round the lip, pitted rust inside, the lower edge catching light.
// The outline goes to `sunk`, so the height map can set the same shape below the paint.
function chip(c: CanvasRenderingContext2D, sunk: [number, number][][], q: () => number, x: number, y: number, R: number) {
  const edge = ragged(q, x, y, R), core = ragged(q, x, y + R * .08, R * .7)
  trace(c, edge, 0, 1.4); c.fillStyle = 'rgba(176,160,136,.45)'; c.fill()
  trace(c, edge); c.fillStyle = 'rgba(112,94,76,.95)'; c.fill()
  c.save(); trace(c, edge); c.clip()
  trace(c, edge, 0, 2.2); c.strokeStyle = 'rgba(16,10,6,.6)'; c.lineWidth = 2.4; c.stroke()
  trace(c, core); c.fillStyle = 'rgba(78,46,30,.94)'; c.fill()
  for (let k = 0; k < Math.min(260, R * R * .7); k++) {
    const a = q() * 6.3, d = Math.sqrt(q()) * R
    dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, .5 + q() * 1.5, .5 + q(), RUST[k % RUST.length])
  }
  c.restore()
  sunk.push(edge)
}

// A run of rusty water: it wanders a little, thins and fades.
function run(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, long: number, wide: number, alpha: number) {
  const g = c.createLinearGradient(0, y, 0, y + long)
  g.addColorStop(0, 'rgba(112,62,32,' + alpha + ')'); g.addColorStop(.35, 'rgba(112,62,32,' + alpha * .6 + ')'); g.addColorStop(1, 'rgba(112,62,32,0)')
  c.strokeStyle = g; c.lineCap = 'round'
  for (const [w, shift] of [[wide * 2.2, 0], [wide, q() - .5]]) {
    c.lineWidth = w
    c.beginPath(); c.moveTo(x + shift, y)
    c.bezierCurveTo(x + (q() - .5) * 5, y + long * .3, x + (q() - .5) * 7, y + long * .65, x + (q() - .5) * 6, y + long)
    c.stroke()
  }
}

// The rivets along each flat bar, shared by the heads and by the rust that weeps from them.
const RIVETS = [-.38, -.19, 0, .19, .38]

// The whole plate's paint as one sheet: chalked old paint, chips to primer and rust, runs below every weld,
// street splash at the foot and bare steel where hands go round the lock. Its height and its roughness go beside it.
function plateFinish() {
  const W = 768, H = 1932, sx = W / CLEAR, sy = H / (HEAD - FOOT)
  const px = (x: number) => (x + CLEAR / 2) * sx, py = (y: number) => (HEAD - y) * sy
  const rough: [number, number, number, number][] = []   // x, y, radius, grey: dark is smooth
  const sunk: [number, number][][] = []
  const map = canvasMap(W, H, c => {
    const q = random(4111)
    c.fillStyle = '#716a5d'; c.fillRect(0, 0, W, H)
    // Broad fading: the old coat chalks pale in some places and holds its dark green-brown in others.
    for (let i = 0; i < 170; i++) {
      const x = q() * W, y = q() * H, R = 40 + q() * q() * 200, tone = ['148,142,122', '66,72,56', '114,94,74', '48,42,36'][i % 4]
      const g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(' + tone + ',' + (.14 + q() * .24) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // The grain of brushed paint and the dust stuck in it.
    for (let i = 0; i < 24000; i++) {
      const x = q() * W, y = q() * H, size = .5 + q() * q() * 1.7
      dot(c, x, y, size, size * (1 + q()), q() < .55 ? 'rgba(24,20,14,' + q() * .26 + ')' : 'rgba(184,176,152,' + q() * .17 + ')')
    }
    // Rain tracks down the paint, soft at both sides.
    for (let i = 0; i < 110; i++) {
      const x = q() * W, y = q() * H, long = 70 + q() * 380, g = c.createLinearGradient(0, y, 0, y + long)
      const tone = q() < .65 ? '30,24,18' : '164,156,134'
      g.addColorStop(0, 'rgba(' + tone + ',0)'); g.addColorStop(.2, 'rgba(' + tone + ',' + (.08 + q() * .16) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.strokeStyle = g; c.lineWidth = 2 + q() * q() * 12; c.lineCap = 'round'
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (q() - .5) * 9, y + long / 2, x + (q() - .5) * 8, y + long); c.stroke()
    }
    // Chips, most of them small and low down.
    for (let i = 0; i < 110; i++) {
      const x = q() * W, y = i < 76 ? H - q() * q() * H * .42 : q() * H, R = 2 + q() * q() * q() * 22
      chip(c, sunk, q, x, y, R)
      if (R > 9) freckle(c, q, x + (q() - .5) * R * 2, y + R, R * .7)
      rough.push([x, y, R, 245])
    }
    // Rust creeps out from every weld line and bleeds down from it.
    for (const [low, high] of PANELS) for (let i = 0; i < 46; i++) {
      const under = i < 28, x = q() * W, y = under ? py(high) + q() * q() * 22 : py(low) - q() * q() * 28, R = 2 + q() * q() * 11
      if (i % 3) freckle(c, q, x, y, R); else chip(c, sunk, q, x, y, R)
      rough.push([x, y, R, 245])
      if (under && q() < .5) run(c, q, x, y, 30 + q() * q() * 260, 1 + q() * q() * 6, .2 + q() * .3)
    }
    // Each rivet weeps down the plate below its bar.
    for (const bar of BARS.slice(1)) for (const x of RIVETS) {
      if (q() < .25) continue
      const y = py(bar - BAR / 2) + 2
      run(c, q, px(x) + (q() - .5) * 8, y, 40 + q() * 150, 1.5 + q() * 3, .35 + q() * .3)
      freckle(c, q, px(x), y + 3, 3 + q() * 6)
    }
    // Dirt held in the angle where the plate meets each bar.
    for (const [low, high] of PANELS) for (const [from, to] of [[py(high), py(high) + 20], [py(low), py(low) - 14]]) {
      const g = c.createLinearGradient(0, from, 0, to)
      g.addColorStop(0, 'rgba(18,12,8,.6)'); g.addColorStop(1, 'rgba(18,12,8,0)')
      c.fillStyle = g; c.fillRect(0, Math.min(from, to), W, Math.abs(to - from))
    }
    // Splash and silt off the lane, thickest at the foot with a tide line above it.
    for (let i = 0; i < 3200; i++) {
      const up = q() * q() * .38, size = .8 + q() * q() * 8 * (1 - up * 2)
      dot(c, q() * W, py(FOOT + up), Math.max(.6, size * .8), Math.max(.6, size), 'rgba(' + (i % 3 ? '118,104,80' : '48,38,28') + ',' + (.1 + q() * .36) * (1 - up) + ')')
    }
    const tide = py(FOOT + .23)
    c.strokeStyle = 'rgba(150,136,108,.28)'; c.lineWidth = 3
    c.beginPath()
    for (let x = 0; x <= W; x += 12) c.lineTo(x, tide + Math.sin(x / 57) * 9 + (q() - .5) * 8)
    c.stroke()
    // Hands: a dark greasy cloud round the lock, steel rubbed bright beside it and key scratches.
    const hx = px(.34), hy = py(1.08)
    const greasy = c.createRadialGradient(hx, hy, 12, hx, hy, 180)
    greasy.addColorStop(0, 'rgba(28,20,12,.66)'); greasy.addColorStop(1, 'rgba(28,20,12,0)')
    c.fillStyle = greasy; c.fillRect(hx - 180, hy - 180, 360, 360)
    for (let i = 0; i < 260; i++) dot(c, hx - 30 + (q() - .5) * q() * 120, hy + 58 + (q() - .5) * q() * 120, 1 + q() * 5, .6 + q() * 2, 'rgba(150,143,128,' + (.08 + q() * .2) + ')', -.5 + q() * .4)
    rough.push([hx - 27, hy + 57, 52, 90])
    c.lineWidth = 1.1
    for (let i = 0; i < 56; i++) {
      const near = i < 30, x = near ? hx + (q() - .5) * 80 : q() * W, y = near ? hy + 20 + q() * 80 : q() * H, a = near ? 1.1 + q() * .9 : q() * 6.3, long = near ? 6 + q() * q() * 26 : 8 + q() * q() * 75
      c.strokeStyle = 'rgba(190,180,160,' + (.1 + q() * .26) + ')'
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * long * .5, y + Math.sin(a) * long * .5 + 4, x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
  })
  // Height: brush ridges in the paint, and every flake sunk and pitted.
  const relief = canvasMap(W / 2, H / 2, c => {
    const q = random(4115)
    c.fillStyle = '#909090'; c.fillRect(0, 0, W / 2, H / 2)
    for (let i = 0; i < 3000; i++) { c.fillStyle = q() < .5 ? '#878787' : '#989898'; c.fillRect(q() * W / 2, q() * H / 2, 1, 2 + q() * 6) }
    c.scale(.5, .5)
    for (const edge of sunk) {
      trace(c, edge); c.fillStyle = '#5c5c5c'; c.fill()
      for (let k = 2; k < edge.length; k += 4) dot(c, (edge[k][0] + edge[0][0]) / 2, (edge[k][1] + edge[0][1]) / 2, 1.5 + q() * 2, 1.5 + q() * 2, q() < .5 ? '#444444' : '#747474')
    }
  })
  relief.colorSpace = T.NoColorSpace
  const gloss = canvasMap(W / 2, H / 2, c => {
    const q = random(4112)
    c.fillStyle = 'rgb(164,164,164)'; c.fillRect(0, 0, W / 2, H / 2)
    for (let i = 0; i < 2600; i++) { const v = 120 + q() * 100 | 0; dot(c, q() * W / 2, q() * H / 2, 1 + q() * 5, 2 + q() * 9, 'rgba(' + v + ',' + v + ',' + v + ',.5)') }
    for (const [x, y, R, v] of rough) dot(c, x / 2, y / 2, R / 2, R * .4, 'rgb(' + v + ',' + v + ',' + v + ')')
  })
  gloss.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap: gloss, roughness: 1, bumpMap: relief, bumpScale: 1.6, metalness: .2, envMapIntensity: .35 })
}

// Flat bar stock: the upper two thirds of its picture is the face, rust-brown paint rubbed thin in soft patches;
// the lower third is for the ledge on top, where black dust lies.
function barFinish() {
  const map = canvasMap(1024, 96, c => {
    const q = random(4113)
    c.fillStyle = '#665d50'; c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 2600; i++) dot(c, q() * 1024, q() * 64, .6 + q() * 3, .5 + q() * 1.4, q() < .55 ? 'rgba(24,18,12,' + q() * .4 + ')' : 'rgba(158,142,120,' + q() * .24 + ')')
    for (let i = 0; i < 34; i++) dot(c, q() * 1024, q() * q() * 16, 8 + q() * q() * 46, 1.5 + q() * 4, 'rgba(146,132,112,' + (.08 + q() * .16) + ')')
    for (let i = 0; i < 46; i++) freckle(c, q, q() * 1024, i % 3 ? 52 + q() * 10 : 6 + q() * 52, 2 + q() * q() * 11)
    c.fillStyle = '#2c261f'; c.fillRect(0, 64, 1024, 32)
    for (let i = 0; i < 1400; i++) dot(c, q() * 1024, 66 + q() * 30, .6 + q() * 3, .6 + q() * 2, q() < .7 ? 'rgba(92,80,62,' + q() * .5 + ')' : 'rgba(10,8,6,.6)')
  })
  return new T.MeshStandardMaterial({ map, roughness: .76, bumpMap: map, bumpScale: .5, metalness: .2, envMapIntensity: .35 })
}

// A length of bar from z to z + deep, its arrises eased by b and its edges out of true by `wobble`. A material
// with a grain is mapped at true scale; the bar finish keeps its face and its dusty ledge apart.
function strip(o: T.Object3D, at: XYZ, long: number, wide: number, deep: number, upright: boolean, seed: number, material: T.Material, b = .0022, wobble = .0018) {
  const q = random(seed), n = Math.max(2, Math.round(long / .07))
  const side = (sign: number) => Array.from({ length: n + 1 }, (_, i) =>
    new T.Vector2(sign * ((long - b * 2) * (i / n - .5)), sign * (wide / 2 - b - (i && i < n ? q() * wobble : 0))))
  const g = new T.ExtrudeGeometry(new T.Shape([...side(-1), ...side(1)]),
    { depth: deep - b * 2, bevelThickness: b, bevelSize: b, bevelSegments: 2 })
  const p = g.attributes.position, uv = g.attributes.uv, normal = g.attributes.normal, from = q(), tile = material.userData.grain
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (tile) uv.setXY(i, from + x / tile, (y + z) / tile)
    else if (!upright && normal.getY(i) > .6) uv.setXY(i, from + x / .9, .04 + .24 * Math.min(1, Math.max(0, z / deep)))
    // The other sides run through the depth of the picture, or one row of it would be drawn out into stripes.
    else if (Math.abs(normal.getY(i)) > .6) uv.setXY(i, from + x / .9, .4 + .5 * Math.min(1, Math.max(0, z / deep)))
    else uv.setXY(i, from + x / .9, .36 + .62 * Math.min(1, Math.max(0, y / wide + .5)))
  }
  const m = new T.Mesh(g, material)
  m.position.set(at[0], at[1], at[2] + b)
  if (upright) m.rotation.z = Math.PI / 2
  o.add(m)
}

// A domed rivet head standing on a face at z.
function rivet(o: T.Object3D, x: number, y: number, z: number, material: T.Material) {
  const m = new T.Mesh(new T.SphereGeometry(.0085, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), material)
  m.rotation.x = Math.PI / 2
  m.scale.y = .7
  m.position.set(x, y, z)
  o.add(m)
}

// The poured step: its arrises worn round and knocked about, standing just in front of the frame.
function sill(o: T.Object3D, material: T.MeshStandardMaterial) {
  const w = 1.075, h = .09, d = .089, q = random(4114)
  const g = new T.BoxGeometry(w, h, d, 40, 5, 5), p = g.attributes.position, uv = g.attributes.uv
  const chips = Array.from({ length: 9 }, () => [(q() - .5) * w, .02 + q() * .045, .008 + q() * .016])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    if (y > h / 2 - .001 && z > d / 2 - .001) {
      let bite = .007 + .003 * Math.sin(x * 61) * Math.sin(x * 23 + 1)
      const inboard = Math.min(1, (w / 2 - Math.abs(x)) / .06)   // the two ends stay whole
      for (const [at, wide, deep] of chips) bite += deep * inboard * Math.max(0, 1 - Math.abs(x - at) / wide)
      p.setXYZ(i, x, y - bite, z - bite * .8)
    }
    uv.setXY(i, uv.getX(i) * w / .8, uv.getY(i) * h / .8)
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(.047, h / 2, .066 + d / 2)
  o.add(m)
}

export function plateDoor() {
  const o = new T.Group()
  const plate = plateFinish(), bar = barFinish()
  const angle = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#6a5e54', roughness: 1, envMapIntensity: .35 })
  angle.userData.grain = .6
  const jamb = painted('barecement', '#5c574d', .9)
  box(o, [0, 1.16, .012], [.94, 2.28, .024], angle)
  for (const [low, high] of PANELS) {
    const sheet = onPlate(0, (low + high) / 2, CLEAR, high - low, 0, plate), uv = sheet.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (low + uv.getY(i) * (high - low) - FOOT) / (HEAD - FOOT))
    o.add(sheet)
  }
  for (const [i, x] of [-.45, .45].entries()) strip(o, [x, 1.16, .024], 2.28, .045, .021, true, 4120 + i, bar)
  for (const [i, y] of BARS.entries()) {
    strip(o, [0, y, .024], CLEAR, BAR, .02, false, 4130 + i, bar)
    for (const [k, x] of RIVETS.entries()) rivet(o, x + Math.sin(i * 7 + k * 3) * .004, y - .002 + Math.sin(i * 5 + k * 11) * .002, .044, angle)
  }
  // The frame: two posts and the head between them, none sharing a face.
  // Their arrises are rendered round and knocked out of true.
  for (const [i, [x, w]] of [[-.56, .16], [.53, .1]].entries()) strip(o, [x, 1.2, 0], 2.4, w, .064, true, 4140 + i, jamb, .007, .006)
  strip(o, [0, 2.37, 0], .96, .12, .064, false, 4142, jamb, .007, .005)
  // A round conduit and a thin cable run down the near post, clear of the step.
  rod(o, [-.56, .02, .09], [-.56, 2.56, .09], .024, angle)
  wire(o, Array.from({ length: 9 }, (_, i): XYZ => [-.505 + [0, .006, -.004, .002, -.007, .004, .007, -.003, 0][i], .02 + i * .2975, .0715]), .006, '#38332c')
  for (const y of [.62, 1.21, 1.8]) box(o, [-.505, y, .0725], [.026, .012, .016], angle)
  for (const y of [.45, 1.35, 2.1]) box(o, [-.56, y, .09], [.075, .03, .062], angle)
  // Three butt hinges: a strap on the leaf and a knuckle in three turns.
  for (const y of [.35, 1.45, 2]) {
    box(o, [-.444, y, .0468], [.024, .11, .003], angle)
    for (const k of [-1, 0, 1]) rod(o, [-.4645, y + k * .04 - .018, .0575], [-.4645, y + k * .04 + .018, .0575], .0115, angle, 12)
  }
  // Latch and hasp on the side away from the hinges: a staple stands out of the strap, and the padlock's shackle
  // passes through it.
  const steel = new T.MeshStandardMaterial({ color: '#777063', roughness: .55, metalness: .6 })
  box(o, [.34, 1.08, .0348], [.15, .045, .011], angle)
  for (const x of [.285, .395]) rivet(o, x, 1.08, .0403, angle)
  const staple = new T.Mesh(new T.TorusGeometry(.0165, .0045, 8, 16, Math.PI), steel)
  staple.rotation.set(Math.PI / 2, 0, Math.PI / 2, 'ZYX')
  staple.position.set(.34, 1.08, .0404)
  const brass = new T.MeshStandardMaterial({ color: '#8d7038', roughness: .48, metalness: .8 })
  const arch = Array.from({ length: 13 }, (_, i) => new T.Vector3(-Math.cos(i / 12 * Math.PI) * .018, Math.sin(i / 12 * Math.PI) * .018, 0))
  const shackle = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.018, -.026, 0), ...arch, new T.Vector3(.018, -.026, 0)]), 40, .005, 10), steel)
  shackle.position.set(.34, 1.058, .0463)
  const lock = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([
    new T.Vector2(-.027, .024), new T.Vector2(.027, .024), new T.Vector2(.03, -.012), new T.Vector2(.018, -.027),
    new T.Vector2(0, -.031), new T.Vector2(-.018, -.027), new T.Vector2(-.03, -.012)]), { depth: .02, bevelThickness: .004, bevelSize: .003, bevelSegments: 3 }), brass)
  lock.position.set(.34, 1.012, .0365)
  o.add(staple, shackle, lock)
  // The keyway in its raised boss.
  rod(o, [.34, 1, .0603], [.34, 1, .0622], .009, brass, 14)
  box(o, [.34, 1, .0632], [.003, .011, .0012], '#15110c')
  // A welded gusset stiffens each corner of the leaf.
  for (const [x, y, turn] of [[-.42, .11, 0], [.42, .11, 1], [.42, 2.25, 2], [-.42, 2.25, 3]]) {
    const gusset = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(.13, 0), new T.Vector2(0, .13)]), { depth: .003, bevelThickness: .0012, bevelSize: .0012, bevelSegments: 2 }), angle)
    gusset.position.set(x, y, .0463)
    gusset.rotation.z = turn * Math.PI / 2
    o.add(gusset)
    rivet(o, x + [1, -1, -1, 1][turn] * .032, y + [1, 1, -1, -1][turn] * .032, .0502, angle)
  }
  // A New Year wish on red paper across the head of the frame.
  const wish = pastedPaper(.5, .1, 4107, '#a8342a', c => {
    c.fillStyle = '#e8c56a'; c.font = 'bold 74px KaiTi,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u5b89\u5e73\u5165\u51fa'].forEach((ch, i) => c.fillText(ch, 74 + i * 122, 54))
  })
  wish.position.set(-.02, 2.37, .066)
  o.add(wish)
  // The collector's chalk: a flat number over two more, then months counted off in five-stroke characters.
  decal(o, -.27, 1.95, .26, .44, 520, 880, .0012, c => {
    const r = random(4101)
    // An earlier figure wiped off with a sleeve.
    for (let i = 0; i < 90; i++) dot(c, 250 + (r() - .5) * 260 * r(), 720 + (r() - .5) * 110, 14 + r() * 46, 3 + r() * 9, 'rgba(204,202,188,' + (.015 + r() * .04) + ')', -.12)
    const glyph: Record<string, number[][]> = {
      '0': [[30, 4, 8, 22, 4, 62, 16, 94, 40, 96, 52, 66, 52, 26, 30, 4]], '1': [[12, 22, 34, 4, 30, 96]], '2': [[8, 22, 26, 4, 48, 14, 46, 38, 6, 94, 54, 90]],
      '4': [[40, 4, 4, 66, 58, 62], [42, 34, 38, 98]], '6': [[42, 4, 14, 36, 6, 76, 24, 96, 48, 84, 44, 58, 24, 52, 10, 66]],
    }
    const write = (text: string, x: number, y: number, k: number) => [...text].forEach((ch, i) => { for (const line of glyph[ch]) {
      const at = line.map((v, n) => (n % 2 ? y + v * k : x + (i * 68 + v) * k) + (r() - .5) * 7)
      chalk(c, r, '026'.includes(ch) ? rounded(at) : at, 11)
    } })
    write('2', 206, 40, 1.45)
    chalk(c, r, [110, 224, 250, 214, 400, 202], 10)
    write('46', 168, 262, 1.45)
    chalk(c, r, [106, 454, 260, 440, 410, 434], 10)
    write('104', 112, 490, 1.45)
  })
  decal(o, .05, 1.5, .42, .15, 840, 300, .0012, c => {
    const r = random(4102)
    // \u6b63 is one stroke a month: two filled and the third begun.
    const strokes = [[10, 22, 190, 12], [100, 20, 96, 250], [102, 130, 178, 124], [42, 140, 40, 250], [4, 258, 200, 244]]
    for (const [i, count] of [5, 5, 3].entries()) for (const [x0, y0, x1, y1] of strokes.slice(0, count))
      chalk(c, r, [40 + i * 270 + x0, 16 + y0, 40 + i * 270 + (x0 + x1) / 2 + (r() - .5) * 12, 16 + (y0 + y1) / 2 + (r() - .5) * 12, 40 + i * 270 + x1, 16 + y1], 9)
  })
  // What is left of a pasted notice: paste stains, a ragged fibrous remnant and two corners still stuck.
  decal(o, .24, 1.93, .24, .34, 480, 680, .0018, c => {
    const r = random(4103)
    const scrap = (pts: number[][], tone: string) => {
      const edge: number[][] = []
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(nx - x, ny - y) / 9)
        for (let k = 0; k < n; k++) edge.push([x + (nx - x) * k / n + (r() - .5) * 13, y + (ny - y) * k / n + (r() - .5) * 13])
      })
      const trace = (dx: number, dy: number) => { c.beginPath(); for (const [x, y] of edge) c.lineTo(x + dx, y + dy); c.closePath() }
      c.fillStyle = 'rgba(14,10,8,.5)'; trace(4, 6); c.fill()
      c.fillStyle = '#d2cab2'; trace(0, 0); c.fill()
      c.fillStyle = tone; trace(2, 3); c.fill()
      c.save(); trace(0, 0); c.clip()
      c.fillStyle = 'rgba(44,32,24,.6)'
      // Columns of small characters, washed past reading.
      c.strokeStyle = 'rgba(44,32,24,.42)'; c.lineCap = 'round'
      for (let x = 66; x < 420; x += 44) for (let y = 70; y < 620; y += 30) for (let k = 0; k < 6; k++) {
        const ax = x + r() * 20, ay = y + r() * 20, flat = k % 2 === 0
        c.lineWidth = 1.4 + r() * 2.2
        c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + (flat ? 6 : -2), ay + (flat ? -1 : 5), ax + (flat ? 5 + r() * 9 : (r() - .5) * 9), ay + (flat ? r() * 2 : 5 + r() * 8)); c.stroke()
      }
      c.fillStyle = 'rgba(44,32,24,.6)'
      for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(96,66,34,' + r() * .3 + ')'; c.fillRect(r() * 480, r() * 680, 2 + r() * 20, 2 + r() * 9) }
      c.restore()
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = 'rgba(176,156,116,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(60 + r() * 360, 60 + r() * 520, 8 + r() * 46, 6 + r() * 34, r() * 3, 0, 7); c.fill() }
    scrap([[60, 40], [390, 52], [352, 170], [420, 250], [300, 300], [318, 470], [210, 380], [150, 420], [132, 262], [48, 210]], '#b3ab93')
    scrap([[70, 560], [160, 600], [120, 640], [58, 636]], '#a8a08a')
    scrap([[350, 590], [420, 566], [428, 646], [372, 640]], '#aaa28c')
  })
  // No tube of its own: the barber's, next door, lights this step.
  const step = painted('barecement', '#827c70', .8)
  sill(o, step)
  // Its shadow line under the leaf, and the grit that gathers against the frame.
  const shade = new T.Mesh(new T.PlaneGeometry(.95, .05), new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1,
    map: canvasMap(256, 32, c => {
      const f = c.createLinearGradient(0, 0, 0, 32); f.addColorStop(0, 'rgba(8,6,4,.85)'); f.addColorStop(1, 'rgba(8,6,4,0)')
      c.fillStyle = f; c.fillRect(0, 0, 256, 32)
    }) }))
  shade.rotation.x = -Math.PI / 2
  shade.position.set(.01, .0905, .092)
  o.add(shade)
  const r = random(4106), grit = new T.DodecahedronGeometry(1), gravel = new T.MeshStandardMaterial({ color: '#4c463a', roughness: 1 })
  for (let i = 0; i < 90; i++) {
    const size = .002 + r() ** 3 * .007, crumb = new T.Mesh(grit, gravel)
    crumb.scale.set(size, size * .55, size * (.7 + r() * .5))
    crumb.position.set(-.47 + r() * .94, .0908 + size * .6, .077 + r() * r() * .04)
    crumb.rotation.y = r() * 6.3
    o.add(crumb)
  }
  return o
}
