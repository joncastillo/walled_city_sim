import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { BRUSH, withBrush } from './canvas-lorry-skins'

// A domestic LPG cylinder of the 13.5 kg size: two pressed steel halves welded at the waist, a foot ring, a
// collar with two hand holes guarding a brass valve. About 0.30 m across and 0.62 m tall; sizes are typical of
// the type, not measured. The dealer (Hop Kee), the telephone number, both liveries and every mark on the steel
// are invented: no real gas company's colours are shown. Used by the gas cyclist and by the kerb delivery.
type Ctx = CanvasRenderingContext2D
type Rect = [number, number, number, number]
type Profile = [number, number][]

export const GAS = { radius: .15, height: .62 }
const R = GAS.radius, DISH = .085, WALL0 = .105, WALL1 = .44, COLLAR = .1, FOOT = .128

// The pressure shell from the bottom of the dish to the valve boss, as [radius, height].
const shell: Profile = (() => {
  const p: Profile = []
  for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; p.push([R * Math.sin(a), WALL0 - DISH * Math.cos(a)]) }
  // The girth weld: a low bead where the two halves meet.
  const mid = (WALL0 + WALL1) / 2
  p.push([R, mid - .009], [R + .0028, mid - .004], [R + .0028, mid + .004], [R, mid + .009])
  for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.355; p.push([R * Math.cos(a), WALL1 + DISH * Math.sin(a)]) }
  const top = p[p.length - 1][1]
  p.push([.032, top], [.032, top + .016], [.02, top + .02])
  return p
})()
const arcs = (p: Profile) => { const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return s }
const shellArc = arcs(shell), SHELL = shellArc[shellArc.length - 1]
// Distances down the shell's skin from the valve boss, in centimetres, for the painter.
const downTo = (index: number) => (SHELL - shellArc[index]) * 100
const SHOULDER = downTo(21), WAIST = downTo(10) - .9, HEEL = downTo(8), ROUND = Math.PI * 2 * R * 100

// The sheet: two liveries, each a wrap for the shell with a strip for the collar and one for the foot ring
// under it, and a row of small pictures for the valve.
const wrap = (livery: number): Rect => [0, livery * 480, 1024, 384]
const collarStrip = (livery: number): Rect => [0, livery * 480 + 384, 512, 96]
const footStrip = (livery: number): Rect => [512, livery * 480 + 384, 512, 96]
const BRASS: Rect = [0, 960, 64, 64], WHEEL: Rect = [64, 960, 64, 64], SEAL: Rect = [128, 960, 64, 64]

// A surface turned about the y axis from a profile, its picture laid in a rectangle of the sheet: u round, v up
// the profile by true length. Doubled points in the profile give a crisp corner.
function turned(profile: Profile, [x, y, w, h]: Rect, around = 32) {
  const s = arcs(profile), total = s[s.length - 1] || 1, n = profile.length
  const slope = (i: number) => {
    const d = new T.Vector2()
    for (const [a, b] of [[i - 1, i], [i, i + 1]]) if (a >= 0 && b < n) { const e = new T.Vector2(profile[b][0] - profile[a][0], profile[b][1] - profile[a][1]); if (e.lengthSq() > 1e-12) d.add(e.normalize()) }
    return d.normalize()
  }
  return sheet(n, around + 1, (i, j) => {
    const a = j / around * Math.PI * 2, [r, py] = profile[i], t = slope(i)
    return [[r * Math.cos(a), py, r * Math.sin(a)], [(x + 1 + (w - 2) * (1 - j / around)) / 1024, 1 - (y + h - 1 - (h - 2) * s[i] / total) / 1024], [t.y * Math.cos(a), -t.x, t.y * Math.sin(a)]]
  })
}

// Paint rubbed, chipped and rusted. Everything is drawn in centimetres on the steel.
function wearShell(c: Ctx, r: () => number, paint: string, under: string, amount: number) {
  // Sun-chalked blotches and the dull film of handling.
  for (let i = 0; i < 60; i++) { const x = r() * ROUND, y = r() * SHELL * 100, rad = 3 + r() * 12, g = c.createRadialGradient(x, y, .2, x, y, rad); g.addColorStop(0, i % 2 ? 'rgba(255,255,255,.1)' : 'rgba(40,32,24,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  // Cylinders ride against each other and are rolled on their foot rims: rings of rubbed paint at the shoulder,
  // the weld and the heel, down to the old coat and then to steel.
  for (const [at, wide, n] of [[SHOULDER + 1.5, 3, 150], [WAIST, 1.5, 200], [HEEL - 2.5, 4, 220], [WAIST - 9, 7, 45], [WAIST + 9, 7, 55]] as const) {
    for (let i = 0; i < n * amount; i++) {
      const x = r() * ROUND, y = at + (r() + r() - 1) * wide, long = .4 + r() * r() * 9
      c.fillStyle = r() < .45 ? under : r() < .5 ? '#5d3a22' : '#77716a'; c.globalAlpha = .35 + r() * .55
      c.fillRect(x, y, long, .12 + r() * .35)
      if (x + long > ROUND) c.fillRect(x - ROUND, y, long, .2)
    }
  }
  c.globalAlpha = 1
  // Chips to rust with a short brown run below each.
  for (let i = 0; i < 90 * amount; i++) {
    const x = r() * ROUND, y = SHOULDER - 6 + r() * (HEEL - SHOULDER + 10), size = .25 + r() * r() * 1.5
    const run = c.createLinearGradient(0, y, 0, y + size * 5); run.addColorStop(0, 'rgba(112,62,28,.5)'); run.addColorStop(1, 'rgba(112,62,28,0)')
    c.fillStyle = run; c.fillRect(x - size * .4, y, size * .8, size * 5)
    c.fillStyle = '#4b2a17'; c.beginPath()
    for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, d = size * (.5 + r() * .6); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .8) }
    c.fill()
    c.fillStyle = 'rgba(160,98,52,.8)'; c.fillRect(x - size * .3, y - size * .2, size * .5, size * .3)
  }
  // The weld bead holds rust, and so does the seam under the collar.
  for (const [at, wide, a] of [[WAIST, .9, .55], [SHOULDER - 9.5, 1.2, .5]] as const) {
    for (let x = 0; x < ROUND; x += .35) { c.fillStyle = 'rgba(96,56,28,' + (a * (.3 + r() * .7)) + ')'; c.fillRect(x, at - wide / 2 + (r() - .5) * .3, .4, wide * (.6 + r() * .6)) }
  }
  for (let i = 0; i < 26; i++) { const x = r() * ROUND, long = 3 + r() * 14, g = c.createLinearGradient(0, SHOULDER - 9, 0, SHOULDER - 9 + long); g.addColorStop(0, 'rgba(104,60,30,.42)'); g.addColorStop(1, 'rgba(104,60,30,0)'); c.fillStyle = g; c.fillRect(x, SHOULDER - 9, .3 + r() * .9, long) }
  // Road dirt thrown up the heel, and the dish underneath gone to brown scale.
  const dirt = c.createLinearGradient(0, HEEL - 12, 0, HEEL + 2); dirt.addColorStop(0, 'rgba(70,58,44,0)'); dirt.addColorStop(1, 'rgba(70,58,44,.6)')
  c.fillStyle = dirt; c.fillRect(0, HEEL - 12, ROUND, 14)
  c.fillStyle = '#4a3324'; c.fillRect(0, HEEL + 1, ROUND, SHELL * 100 - HEEL)
  for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(128,78,40,.5)' : 'rgba(24,18,14,.5)'; c.fillRect(r() * ROUND, HEEL + r() * (SHELL * 100 - HEEL), .3 + r() * 1.2, .2 + r() * .6) }
  // Fine grit over everything.
  for (let i = 0; i < 5000; i++) { c.fillStyle = r() < .5 ? 'rgba(20,16,12,.16)' : 'rgba(255,250,240,.1)'; c.fillRect(r() * ROUND, r() * SHELL * 100, .1 + r() * .25, .1 + r() * .2) }
  void paint
}

// Lettering in centimetres on a picture whose pixels are not square.
function letters(c: Ctx, text: string, x: number, y: number, size: number, sx: number, sy: number, font: string, ink: string, spread = 0) {
  c.save()
  c.translate(x, y); c.scale(1 / sx, 1 / sy)
  c.font = font.replace('#', String(Math.round(size * sy)))
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.scale(sx / sy, 1)
  if (spread) [...text].forEach((ch, i, all) => c.fillText(ch, (i - (all.length - 1) / 2) * spread * sy, 0)); else c.fillText(text, 0, 0)
  c.restore()
}

type Livery = { body: string, cap: string, band: string | null, ink: string, under: string, wear: number, seed: number }
// Livery 0: aluminium paint with a red cap. Livery 1: an older cylinder in faded blue, repainted over green.
const liveries: Livery[] = [
  { body: '#a7aaa3', cap: '#9d2b22', band: null, ink: '#1d2a44', under: '#7d2a22', wear: 1, seed: 811 },
  { body: '#5f8296', cap: '#5f8296', band: '#d8d5c6', ink: '#e4e1d2', under: '#55705a', wear: 1.6, seed: 823 },
]

function paintWrap(c: Ctx, livery: number) {
  const l = liveries[livery], [x0, y0, w, h] = wrap(livery), r = seeded(l.seed), sx = w / ROUND, sy = h / (SHELL * 100)
  c.save()
  c.beginPath(); c.rect(x0, y0, w, h); c.clip()
  c.translate(x0, y0); c.scale(sx, sy)
  c.fillStyle = l.body; c.fillRect(0, 0, ROUND, SHELL * 100)
  // Brush marks of a hand repaint run round the steel.
  for (let y = 0; y < SHELL * 100; y += .22) { c.fillStyle = 'rgba(' + (r() < .5 ? '255,255,255' : '30,30,30') + ',' + r() * .06 + ')'; c.fillRect(0, y, ROUND, .22) }
  c.fillStyle = l.cap; c.fillRect(0, 0, ROUND, SHOULDER + 2.5)
  if (l.band) { c.fillStyle = l.band; c.fillRect(0, SHOULDER + 3, ROUND, 3.2) }
  // Twice round: the dealer's stencil, what is inside, and the number to ring for a refill.
  const cjk = 'bold #px ' + BRUSH, latin = 'bold #px Arial, sans-serif'
  for (const at of [.27, .77]) {
    const x = ROUND * at
    c.globalAlpha = .9
    letters(c, '\u5408\u8a18', x, SHOULDER + 12.5, 8.4, sx, sy, cjk, l.ink, 9.4)
    letters(c, '\u77f3\u6cb9\u6c23', x, SHOULDER + 21, 6, sx, sy, cjk, l.ink, 6.8)
    letters(c, 'L.P. GAS', x, WAIST + 5.2, 2.7, sx, sy, latin, l.ink)
    letters(c, '\u96fb\u8a71 3-829147', x, WAIST + 9.6, 2.5, sx, sy, cjk, l.ink)
    c.globalAlpha = 1
  }
  // A flammable gas diamond stuck between the stencils, its paper scuffed and one corner gone.
  for (const [at, torn] of [[.52, 0], [.02, 1]] as const) {
    c.save(); c.translate(ROUND * at + 2, SHOULDER + 15); c.rotate(Math.PI / 4 + (torn ? .08 : -.05))
    c.fillStyle = '#b3241c'; c.fillRect(-4.6, -4.6, 9.2, 9.2)
    c.strokeStyle = '#e8dfca'; c.lineWidth = .25; c.strokeRect(-4, -4, 8, 8)
    c.rotate(-Math.PI / 4)
    c.fillStyle = '#efe6d2'; c.beginPath(); c.moveTo(0, -3.6); c.bezierCurveTo(2.2, -1.6, 1.6, .2, .1, .4); c.bezierCurveTo(-1.8, .2, -1.6, -1.4, -.5, -2); c.bezierCurveTo(-.6, -1.2, .2, -1.6, 0, -3.6); c.fill()
    c.restore()
    letters(c, '\u6613\u71c3\u6c23\u9ad4', ROUND * at + 2, SHOULDER + 17.6, 1.5, sx, sy, cjk, '#efe6d2')
    c.fillStyle = l.body
    for (let i = 0; i < 40 + torn * 60; i++) c.fillRect(ROUND * at + 2 + (r() - .5) * 12, SHOULDER + 15 + (r() - .5) * 12, .2 + r() * 1.6, .1 + r() * .5)
  }
  // Test dates and weights stamped into the shoulder, picked out by dirt.
  letters(c, 'T.W. 15.2 KG   W.C. 32.1 L   TEST 6 87', ROUND * .5, SHOULDER - 3.2, 1.25, sx, sy, latin, 'rgba(30,20,16,.6)')
  wearShell(c, r, l.body, l.under, l.wear)
  c.restore()
}

// The collar and the foot ring are strips of the same paint with their openings cut clean through.
function paintStrips(c: Ctx, livery: number) {
  const l = liveries[livery], r = seeded(l.seed + 7)
  for (const [strip, tone, isFoot] of [[collarStrip(livery), l.cap, false], [footStrip(livery), l.body, true]] as const) {
    const [x, y, w, h] = strip
    c.fillStyle = tone; c.fillRect(x, y, w, h)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(24,18,14,.2)' : 'rgba(255,250,240,.12)'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2) }
    // Bare rubbed steel and rust along the edge that takes the knocks: the collar's top, the foot's bottom.
    for (let i = 0; i < (isFoot ? 520 : 300) * l.wear; i++) {
      const edge = r() * r() * h * (isFoot ? .8 : .5), py = isFoot ? y + h - 2 - edge : y + edge
      c.fillStyle = r() < .4 ? '#78726a' : r() < .6 ? '#5d3a22' : l.under; c.globalAlpha = .4 + r() * .5
      c.fillRect(x + r() * w, py, 2 + r() * 12, 1 + r() * 2.5)
    }
    c.globalAlpha = 1
    if (isFoot) {
      const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(.2, 'rgba(66,48,34,0)'); g.addColorStop(1, 'rgba(66,48,34,.75)')
      c.fillStyle = g; c.fillRect(x, y, w, h)
    }
    c.globalCompositeOperation = 'destination-out'
    if (isFoot) {
      // Four drain notches in the foot's bottom edge.
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(x + (i + .5) * w / 4, y + h, 17, 15, 0, 0, 6.3); c.fill() }
    } else {
      // Two hand holes, opposite each other, and the valve's window between them on one side.
      for (const at of [.25, .75]) { c.beginPath(); c.roundRect(x + at * w - 46, y + 20, 92, 38, 16); c.fill() }
    }
    c.globalCompositeOperation = 'source-over'
  }
}

function paintSmall(c: Ctx) {
  const r = seeded(857)
  // Brass, dulled brown with a bright thread where the regulator screws on.
  let [x, y, w, h] = BRASS
  c.fillStyle = '#9a7a3a'; c.fillRect(x, y, w, h)
  for (let i = 0; i < 300; i++) { c.fillStyle = r() < .5 ? 'rgba(52,38,18,.35)' : 'rgba(226,196,120,.3)'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 5, 1) }
  for (let py = 4; py < h; py += 5) { c.fillStyle = 'rgba(40,28,12,.35)'; c.fillRect(x, y + py, w, 1.5) }
  // The hand wheel: red paint over die-cast metal, worn through on the lobes.
  ;[x, y, w, h] = WHEEL
  c.fillStyle = '#8e2a20'; c.fillRect(x, y, w, h)
  for (let i = 0; i < 160; i++) { c.fillStyle = r() < .5 ? 'rgba(170,166,156,.6)' : 'rgba(40,16,12,.4)'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 4, 1 + r() * 2) }
  // The dealer's paper seal over the outlet of a full cylinder.
  ;[x, y, w, h] = SEAL
  c.fillStyle = '#d9d2b8'; c.fillRect(x, y, w, h)
  c.fillStyle = '#a3271f'; c.fillRect(x, y + 22, w, 20)
  for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(60,50,36,.25)'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1) }
}

let made: T.MeshStandardMaterial | null = null
// One material for every cylinder: painted steel, cut through where the collar and foot are open.
export function gasSkin() {
  if (made) return made
  const draw = (c: Ctx) => { c.clearRect(0, 0, 1024, 1024); for (const i of [0, 1]) { paintWrap(c, i); paintStrips(c, i) } paintSmall(c) }
  const map = canvasMap(1024, 1024, draw, true)
  withBrush(map, () => draw((map.image as HTMLCanvasElement).getContext('2d')!))
  // Dull paint; the brass and the bare rubbed rings would be brighter, but one roughness serves at this size.
  return made = new T.MeshStandardMaterial({ name: 'gas-cylinder', map, roughness: .58, metalness: .18, side: T.DoubleSide, alphaTest: .5 })
}

// The geometry of one cylinder standing on y 0, for each livery, built once. sealed: a full cylinder still has
// the dealer's paper seal over its outlet.
const shapes = new Map<string, T.BufferGeometry[]>()
function shape(livery: number, sealed: boolean) {
  const key = livery + (sealed ? 's' : 'e'), had = shapes.get(key)
  if (had) return had
  const list: T.BufferGeometry[] = []
  list.push(turned(shell, wrap(livery), 36))
  // Collar: one thickness of plate with a rolled top edge. Its foot stands on the shoulder.
  const [cx, cy, cw, ch] = collarStrip(livery), [fx, fy, fw, fh] = footStrip(livery)
  list.push(turned([[COLLAR, .498], [COLLAR, GAS.height - .006]], [cx, cy, cw, ch], 32))
  const roll = (radius: number, y: number, rect: Rect) => { const p: Profile = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; p.push([radius + .0055 * Math.cos(a), y + .0055 * Math.sin(a)]) } return turned(p, rect, 32) }
  list.push(roll(COLLAR, GAS.height - .0055, [cx, cy + 1, cw, 6]))
  // Foot ring, rolled under at the bottom.
  list.push(turned([[FOOT, .004], [FOOT, .066]], [fx, fy, fw, fh], 32))
  list.push(roll(FOOT - .003, .0055, [fx, fy + 40, fw, 6]))
  // The valve: a brass body on the boss, its outlet to one side (toward +x) and a hand wheel on a spindle.
  const top = shell[shell.length - 1][1]
  list.push(turned([[.02, top - .002], [.02, top + .012], [.014, top + .016], [.014, top + .05], [.006, top + .054], [.006, top + .064]], BRASS, 10))
  const outlet = turned([[.0105, 0], [.0105, .03], [.006, .03]], sealed ? SEAL : BRASS, 10)
  outlet.rotateZ(-Math.PI / 2).translate(.012, top + .034, 0)
  list.push(outlet)
  const wheel: Profile = [[.0, top + .062], [.027, top + .062], [.029, top + .066], [.029, top + .072], [.026, top + .076], [0, top + .076]]
  const knob = turned(wheel, WHEEL, 16), p = knob.attributes.position
  // Finger flutes round the wheel's edge.
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), rad = Math.hypot(p.getX(i), p.getZ(i)); if (rad > .02) { const s = 1 - .1 * (.5 + .5 * Math.cos(a * 8)); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s) } }
  list.push(knob)
  shapes.set(key, list)
  return list
}

// Put one cylinder into a collector: its foot at at, turned by turn (Euler angles; the outlet points to +x
// before turning). About 1,900 triangles.
export function gasCylinder(k: Parts, at: V3, turn: V3 = [0, 0, 0], livery = 0, sealed = true) {
  const skin = gasSkin()
  for (const g of shape(livery, sealed)) k.put(skin, g.clone(), at, turn)
}
