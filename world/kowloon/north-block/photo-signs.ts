import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { facadeTile, slab } from './farside'
import { hang, painted } from './signboards'
import { boardFrames } from './board-frames'
import { van } from './vehicles'
import { weather } from './road-grime'
import { contactShadow } from '../../../components/vehicles/contact-shadow'

// The road boards west of the alley mouth, matched to Ian Lambot's night view of Tung Tau Tsuen Road looking west
// (research photo P02, about nos. 15 to 19). Names and order are from the photo; the plan places no. 18 beside the mouth.
// Camera solve, in the photo's 1920 x 1508 pixels: the board tops and feet meet at (971, 1304), so the lens looks along
// the road with a raised horizon. Focal length, eye height and the boards' stand-off are estimates.
export const photo = { vx: 971, vy: 1304, f: 1600, eye: 1.7, x: 4, z: -3.2 }
const row = 2.6 // metres from the lens to the middle of the projecting boards
const wall = 1.68 // the frontage, measured in the model
const front = .45 - -3.2 // and to a long board carried flat out in front of the balconies

// LXGW WenKai TC Bold (SIL Open Font License, public/fonts/signs-brush-OFL.txt), cut to the characters on these boards.
// Regenerate the file if the wording changes.
const FONT = '"SignBrush", "DFKai-SB", "KaiTi", serif'
export async function loadSignFont() {
  // The second file carries the characters on the road shop boards (ground/tung-tau-tsuen/shops/signs.ts).
  await Promise.all([['SignBrush', 'signs-brush'], ['SignBrushShop', 'signs-brush-shop'], ['SignBrushEstate', 'signs-brush-estate']].map(async ([family, file]) => {
    try {
      document.fonts.add(await new FontFace(family, 'url(/fonts/' + file + '.woff2)').load())
    } catch { /* the device's own kai or serif face stands in */ }
  }))
}
const paper = '#e9e2d2', black = '#171412', red = '#a8201a', scarlet = '#c01f1c'

// [text, ink, size as a share of the board's short side]. Horizontal boards of the time read right to left.
type Line = [string, string, number]
type Board = { box: [number, number, number, number], ground: string, lines: Line[], down?: boolean, flat?: boolean }
const boards: Board[] = [
  { box: [0, 215, 272, 590], ground: paper, flat: true, lines: [['\u{7f8e}\u{7406}\u{91ab}\u{7642}\u{6240}', red, .46], ['\u{76ae}\u{819a}\u{75db}\u{75c7}\u{5c08}\u{79d1}', black, .2]] },
  { box: [0, 636, 137, 918], ground: scarlet, lines: [['\u{91ab}\u{8a3a}\u{6240}', '#f4dc9a', .3], ['\u{516d}\u{865f}\u{4e00}\u{6a13}', '#f4dc9a', .18]] },
  { box: [246, 470, 348, 722], ground: '#9e1b18', down: true, lines: [['\u{8001}\u{4eba}\u{8857}\u{5730}\u{4e0b}', paper, .26], ['\u{4e5d}\u{9f8d}\u{57ce}\u{9752}\u{5c11}\u{5e74}', paper, .26]] },
  { box: [502, 232, 606, 712], ground: paper, down: true, lines: [['\u{694a}\u{6c38}\u{5149}\u{7259}\u{79d1}', black, .8]] },
  { box: [358, 755, 606, 878], ground: paper, lines: [['\u{7259}\u{79d1}', black, .34], ['\u{694a}\u{6c38}\u{5149}', black, .5]] },
  { box: [206, 925, 511, 1032], ground: paper, lines: [['\u{694a}\u{6cf0}\u{660c}\u{58eb}\u{591a}', scarlet, .68]] },
  { box: [692, 662, 761, 955], ground: paper, down: true, lines: [['\u{8a31}\u{71be}\u{660c}\u{7259}\u{79d1}', black, .8]] },
  { box: [684, 955, 828, 1006], ground: paper, lines: [['\u{8a31}\u{71be}\u{660c}\u{7259}\u{79d1}', black, .62]] },
  { box: [493, 998, 624, 1100], ground: paper, lines: [['\u{842c}\u{570b}\u{8a3a}\u{6240}', black, .3], ['\u{897f}\u{91ab}\u{502b}\u{7acb}\u{5ec9}\u{4e3b}\u{6cbb}', red, .16], ['\u{5167}\u{5152}\u{5916}\u{79d1}\u{82b1}\u{67f3}', red, .16]] },
  { box: [494, 1106, 627, 1162], ground: paper, lines: [['\u{856d}\u{8587}\u{8587}\u{5a66}\u{79d1}', black, .56]] },
  { box: [558, 1164, 721, 1203], ground: paper, lines: [['\u{660c}\u{7259}\u{79d1}', black, .8]] },
  { box: [636, 975, 678, 1128], ground: paper, down: true, lines: [['\u{4e2d}\u{83ef}\u{7259}\u{79d1}', red, .7]] },
  { box: [684, 1064, 810, 1126], ground: paper, lines: [['\u{897f}\u{91ab}\u{9673}\u{8a60}\u{862d}', black, .46]] },
  { box: [797, 1083, 910, 1186], ground: scarlet, lines: [['Coke', paper, .42], ['\u{677e}\u{767c}\u{51b0}\u{5ba4}', paper, .24]] },
  { box: [722, 1136, 796, 1185], ground: '#d9b12c', lines: [['\u{6d32}\u{76ae}\u{978b}', '#1d2f6e', .55]] },
  { box: [780, 1206, 890, 1262], ground: paper, lines: [['\u{885b}\u{4eba}\u{91ab}\u{5e2b}', black, .46]] },
  { box: [588, 122, 772, 202], ground: '#bfb5a4', lines: [['\u{7f8e}\u{6771}\u{91ab}\u{5b78}\u{5316}\u{9a57}\u{4e2d}\u{5fc3}', black, .26], ['18\u{865f}\u{4e09}\u{6a13}', black, .28]] },
  { box: [789, 877, 846, 952], ground: paper, down: true, lines: [['\u{9673}\u{9f8d}\u{73cd}', red, .46], ['\u{91ab}\u{751f}', black, .46]] },
]

// Where each matched board hangs: centre, size along the road or out from the wall, and height.
function matched(b: Board) {
  const [l, t, r, bottom] = b.box, cx = (l + r) / 2, cy = (t + bottom) / 2
  const out = b.flat ? front : row
  // Distance along the road follows from how far the board sits from the vanishing point.
  const near = b.flat ? out * photo.f / (photo.vx - l) : out * photo.f / (photo.vx - cx)
  const far = b.flat ? out * photo.f / (photo.vx - r) : near
  const d = (near + far) / 2, m = d / photo.f
  const w = b.flat ? far - near : (r - l) * m, h = (bottom - t) * m
  return { w, h, x: photo.x - d, y: photo.eye + (photo.vy - cy) * m, z: photo.z + (b.flat ? out : (photo.vx - cx) * m) }
}

// The photograph fixes each board on screen, not in depth, so two can land in the same space. Taken in order, a board
// that would cross one already up is moved along the road until it is clear.
const slots = new Map<Board, ReturnType<typeof matched>>()
const spaceOf = (b: Board, { w, h, x, y, z }: ReturnType<typeof matched>) => {
  const sx = b.flat ? w + .2 : .16, sz = b.flat ? .14 : w
  return new T.Box3(new T.Vector3(x - sx / 2, y - h / 2, z - sz / 2), new T.Vector3(x + sx / 2, y + h / 2 + .16, z + sz / 2 + (b.flat ? .2 : 1)))
}
{
  const up: T.Box3[] = []
  for (const b of boards) {
    const at = matched(b), from = { x: at.x, z: at.z }
    for (let k = 1; k <= 24 && up.some(o => o.intersectsBox(spaceOf(b, at))); k++) {
      // Alternate farther and nearer along the road; a flat board steps out from the wall instead.
      const step = Math.ceil(k / 2) * (k % 2 ? -1 : 1)
      if (b.flat) at.z = from.z - Math.ceil(k / 2) * .09
      else at.x = from.x + step * .12
    }
    up.push(spaceOf(b, at))
    slots.set(b, at)
  }
}
const place = (b: Board) => slots.get(b)!

// The space the boards take, so nothing else is built through them.
const taken = boards.map(b => {
  const { w, h, x, y, z } = place(b), sx = b.flat ? w : .12, sz = b.flat ? .12 : w
  return new T.Box3(new T.Vector3(x - sx / 2, y - h / 2, z - sz / 2), new T.Vector3(x + sx / 2, y + h / 2, z + sz / 2)).expandByScalar(.06)
})
export const throughBoard = (box: T.Box3) => taken.some(t => t.intersectsBox(box))

function face(b: Board, w: number, h: number) {
  const scale = 512 / Math.max(w, h)
  const map = canvasMap(Math.max(64, Math.round(w * scale)), Math.max(64, Math.round(h * scale)), c => {
    const cw = c.canvas.width, ch = c.canvas.height, short = Math.min(cw, ch)
    c.fillStyle = b.ground; c.fillRect(0, 0, cw, ch)
    c.strokeStyle = b.ground === paper ? black : paper; c.lineWidth = 4; c.strokeRect(4, 4, cw - 8, ch - 8)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    let used = 0
    const total = b.lines.reduce((sum, l) => sum + l[2], 0)
    for (const [text, ink, size] of b.lines) {
      const glyphs = /^[\x00-\x7f]+$/.test(text) ? [text] : [...text]
      c.fillStyle = ink
      // The painted strokes were heavy; an outline in the same ink thickens the face.
      const write = (g: string, x: number, y: number, max?: number) => {
        c.strokeStyle = ink
        c.lineWidth = parseInt(c.font.match(/(\d+)px/)![1]) * .045
        c.lineJoin = 'round'
        c.strokeText(g, x, y, max)
        c.fillText(g, x, y, max)
      }
      if (b.down) {
        // Columns run from the right; each character is squeezed to fit its share of the height.
        const x = cw - (used + size / 2) / total * cw, step = ch * .94 / glyphs.length
        c.font = '900 ' + Math.floor(Math.min(cw * size / total, step) * .96) + 'px ' + FONT
        glyphs.forEach((g, k) => write(g, x, ch * .03 + step * (k + .5)))
      } else {
        const y = (used + size / 2) / total * ch, step = cw * .92 / glyphs.length
        c.font = '900 ' + Math.floor(Math.min(short * size / Math.max(total, .8), step * (glyphs.length > 1 ? 1 : 3))) + 'px ' + FONT
        glyphs.forEach((g, k) => write(g, glyphs.length > 1 ? cw * .96 - step * (k + .5) : cw / 2, y, cw * .9))
      }
      used += size
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(60,45,28,' + (.03 + (i % 5) * .014) + ')'; c.fillRect((i * 137) % cw, (i * 71) % ch, 2 + i % 6, 5 + i % 23) }
  })
  painted(map, 'sign-photo-' + boards.indexOf(b))
  // Lit by the tubes under them at night.
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .3 })
}

// wallAt gives the built front behind a point (facade-depth.ts), or null where there is none to fix to.
export function photoSigns(wallAt: (x: number, y: number) => number | null) {
  const g = new T.Group(), rim = new T.MeshLambertMaterial({ color: '#2f2a25' })
  const part = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number, yaw = 0) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.rotation.y = yaw
    g.add(m)
    return m
  }
  const frames = boardFrames()
  for (const b of boards) {
    const { w, h, x, y, z } = place(b)
    const art = face(b, w, h)
    if (b.flat) {
      part(new T.BoxGeometry(w, h, .08), rim, x, y, z)
      part(new T.PlaneGeometry(w - .03, h - .03), art, x, y, z - .045, Math.PI)
      const key = 'nb-sign-photo-' + boards.indexOf(b), back = wallAt(x, y) ?? wall
      frames.add(w, h, x, y, z - .045, Math.PI, key)
      hang(part, rim, x, y, z, w, h, true, back)
      for (const s of [-1, 1]) frames.mount(key, x + s * (w / 2 + .05), y + h / 2 + .13, back)
      continue
    }
    // Perpendicular to the wall, lettered on both sides, on a lower arm and hung from a bar.
    part(new T.BoxGeometry(.08, h, w), rim, x, y, z)
    for (const s of [-1, 1]) {
      part(new T.PlaneGeometry(w - .03, h - .03), art, x + s * .045, y, z, s * Math.PI / 2)
      frames.add(w, h, x + s * .045, y, z, s * Math.PI / 2, 'nb-sign-photo-' + boards.indexOf(b))
    }
    const reach = (wallAt(x, y) ?? wall) - z
    part(new T.BoxGeometry(.04, .04, reach), rim, x, y - h / 2 + .06, z + reach / 2)
    // Over a lane mouth there is no front behind the arm: a bar runs from its end to the nearest one.
    if (wallAt(x, y) === null) for (let off = .1; off < 3; off += .1) {
      const side = [off, -off].find(o => wallAt(x + o, y) !== null)
      if (side === undefined) continue
      part(new T.BoxGeometry(Math.abs(side) + .08, .06, .06), rim, x + side / 2, y - h / 2 + .06, z + reach)
      break
    }
    hang(part, rim, x, y, z, w, h, false, z + reach)
    if (wallAt(x, y) !== null) for (const up of [-h / 2 + .06, h / 2 + .13]) frames.mount('nb-sign-photo-' + boards.indexOf(b), x, y + up, z + reach)
  }

  g.add(frames.done())

  // Tall street lamps, placed where their heads show in the photograph; the poles stand on the pavement edge.
  const pole = new T.MeshLambertMaterial({ color: '#4a4f4c' }), head = new T.MeshBasicMaterial({ color: '#eef6ff' })
  for (const [px, py, d] of [[1048, 942, 24], [1674, 1112, 38], [1476, 1190, 56]]) {
    const x = photo.x - d, y = photo.eye + (photo.vy - py) * d / photo.f, z = photo.z - (px - photo.vx) * d / photo.f
    const foot = -2.42, reach = Math.abs(z - foot)
    part(new T.CylinderGeometry(.07, .1, y, 8), pole, x, y / 2, foot)
    part(new T.BoxGeometry(.07, .07, reach), pole, x, y, (z + foot) / 2)
    part(new T.SphereGeometry(.2, 10, 8), head, x, y - .06, z)
  }

  // Kerb railing along the pavement edge, open at the alley mouth.
  const iron = new T.MeshLambertMaterial({ color: '#8f908a' })
  for (let x = -30; x < -2.4; x += 2.2) {
    if (Math.abs(x + 13.4) < 1.2) continue // a gap to cross by
    for (const y of [.55, .98]) part(new T.BoxGeometry(2.2, .05, .05), iron, x + 1.1, y, -2.55)
    for (let k = 0; k < 4; k++) {
      part(new T.BoxGeometry(.045, 1, .045), iron, x + k * .55, .5, -2.55)
      // A foot flange and its shade seat each post on the paving.
      part(new T.CylinderGeometry(.045, .055, .03, 8), iron, x + k * .55, .105, -2.55)
      const shade = contactShadow(.3, .3, .095)
      shade.position.x = x + k * .55; shade.position.z = -2.55
      g.add(shade)
    }
  }
  // Shut fronts as in the photograph: pleated steel gates with paper slips, and a corrugated roller shutter.
  const shut = (roller: boolean) => new T.MeshLambertMaterial({ map: canvasMap(512, 512, c => {
    c.fillStyle = roller ? '#6e716f' : '#5d6361'; c.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 32; k++) {
      c.fillStyle = k % 2 ? 'rgba(20,20,20,.42)' : 'rgba(255,255,255,.2)'
      if (roller) c.fillRect(0, k * 16, 512, 7)
      else c.fillRect(k * 16, 0, 7, 512)
    }
    weather(c, 512, 512, roller ? 41 : 63, 1.6)
    if (!roller) for (const x of [96, 224, 336, 432]) {
      c.fillStyle = '#d9cfb4'; c.fillRect(x, 90, 34, 250)
      c.fillStyle = '#35241c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 30px ' + FONT
      const slip = ['\u{7259}', '\u{79d1}', '\u{8a3a}', '\u{6240}']
      slip.forEach((ch, i) => c.fillText(ch, x + 17, 120 + i * 58))
    }
  }) })
  const lit = (m: T.MeshLambertMaterial) => { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .12; return m }
  const pleated = lit(shut(false)), roller = lit(shut(true))
  for (const [x, w, m] of [[-6.15, 2.1, pleated], [-3.7, 2.3, roller]] as const)
  {
    const zl = wallAt(x - w / 2 + .3, 1.6) ?? wall, zr = wallAt(x + w / 2 - .3, 1.6) ?? wall
    const slope = Math.abs(zr - zl) < .5 ? (zr - zl) / (w - .6) : 0
    part(new T.PlaneGeometry(w, 2.5), m, x, 1.27, (zl + zr) / 2 - .09, Math.PI - Math.atan(slope))
  }
  // The tubes under the boards that light the pavement.
  const tube = new T.MeshBasicMaterial({ color: '#f4f8ff' })
  for (const x of [-18.4, -12.6, -7.2, -3.4]) part(new T.BoxGeometry(1.2, .05, .05), tube, x, 2.66, (wallAt(x, 2.66) ?? wall) - .06)

  // Upper floors: iron cages hung off the windows, some with washing, a few windows lit behind them, as the photograph
  // shows above the boards. Their exact spacing is not legible, so it is varied from a fixed seed.
  let seed = 4801
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bar = new T.MeshLambertMaterial({ color: '#23251f' }), cloth = ['#8f938c', '#5b6b80', '#8a5a52'].map(color => new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  const lamp = ['#dcebff', '#ffdfa6'].map(color => new T.MeshLambertMaterial({ color: '#3a3830', emissive: color, emissiveIntensity: .55 }))
  for (let floor = 1; floor < 6; floor++) for (let x = -21 + rand(); x < -1.6; x += 1.5 + rand() * .5) {
    if (rand() < .2) continue
    const w = 1 + rand() * .45, h = 1.15 + rand() * .5, deep = .34 + rand() * .3, y = floor * 2.9 + 1.45
    const lit = rand() < .2, warm = rand() < .6 ? 0 : 1, washing = rand() < .3
    // Fixed only where both ends find a wall that runs more or less straight between them.
    const zl = wallAt(x - w / 2, y), zr = wallAt(x + w / 2, y)
    if (zl === null || zr === null || Math.abs(zr - zl) > .45) continue
    const front = Math.min(zl, zr) - deep
    if (throughBoard(new T.Box3(new T.Vector3(x - w / 2, y - h / 2, front), new T.Vector3(x + w / 2, y + h / 2, Math.max(zl, zr))))) continue
    const yaw = -Math.atan((zr - zl) / w), cos = Math.cos(yaw), sin = Math.sin(yaw), mid = (zl + zr) / 2
    // u runs along the wall and out stands off it.
    const hang = (geometry: T.BufferGeometry, material: T.Material, u: number, v: number, out: number, turn = 0) =>
      part(geometry, material, x + u * cos - out * sin, v, mid - u * sin - out * cos, yaw + turn)
    if (lit) hang(new T.PlaneGeometry(w * .7, h * .7), lamp[warm], 0, y, .03, Math.PI)
    for (let k = 0; k <= 6; k++) hang(new T.BoxGeometry(.018, h, .018), bar, -w / 2 + k * w / 6, y, deep)
    for (const edge of [-h / 2, 0, h / 2]) hang(new T.BoxGeometry(w, .025, .025), bar, 0, y + edge, deep)
    for (const side of [-w / 2, w / 2]) for (const edge of [-h / 2, h / 2]) hang(new T.BoxGeometry(.025, .025, deep), bar, side, y + edge, deep / 2)
    hang(new T.BoxGeometry(w, .04, deep), bar, 0, y - h / 2, deep / 2)
    if (washing) hang(new T.PlaneGeometry(.35 + rand() * .3, .5 + rand() * .25), cloth[Math.floor(rand() * 3)], (rand() - .5) * w * .5, y - .1, deep + .03)
  }

  console.log('wallprobe', JSON.stringify([-20, -16, -12, -8, -4, -2].map(x => [x, ...[1.6, 4.3, 7.2, 10.1, 13].map(y => wallAt(x, y)?.toFixed(2) ?? null)])))
  // Drainpipes down the front, water pipes run along it, and wiring draped from floor to floor, as thick on the upper
  // storeys as in the photograph. In front of the cages, behind the boards.
  const pipePaint = ['#4b4f47', '#6b4a37', '#8a8c82'].map(color => new T.MeshLambertMaterial({ color })), flex = new T.MeshLambertMaterial({ color: '#0e0f11' })
  let w = 6113
  const roll = () => (w = (w * 16807) % 2147483647) / 2147483647
  const line = (points: [number, number, number][], radius: number, m: T.Material) =>
    part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 6, radius, 4), m, 0, 0, 0)
  // Every piece takes its depth from the wall behind it and stops where the wall does.
  for (let x = -21; x < -1.6; x += 1.3 + roll() * 1.9) {
    const top = 9 + roll() * 9, m = pipePaint[Math.floor(roll() * 3)], r = .03 + roll() * .035
    for (let y = 2.9; y < top; y += 1.45) {
      const z = wallAt(x, y + .7)
      if (z === null) continue
      part(new T.CylinderGeometry(r, r, 1.47, 6), m, x, y + .72, z - r - .02)
      part(new T.BoxGeometry(r * 3.2, .06, r * 3.2), m, x, y + .1, z - r - .02)
    }
  }
  for (let y = 3.1; y < 15; y += 1.45) {
    if (roll() < .3) continue
    const a = -21 + roll() * 9, b = Math.min(-1.6, a + 4 + roll() * 12), m = pipePaint[Math.floor(roll() * 3)], r = .018 + roll() * .025
    let run: [number, number, number][] = []
    const lay = () => { if (run.length > 1) line(run, r, m); run = [] }
    for (let x = a; x <= b; x += .6) {
      const z = wallAt(x, y)
      if (z === null || (run.length && Math.abs(z - r - .03 - run[run.length - 1][2]) > .3)) lay()
      if (z !== null) run.push([x, y - roll() * .03, z - r - .03])
    }
    lay()
  }
  for (let i = 0; i < 90; i++) {
    const x = -21 + roll() * 17, y = 3 + roll() * 13, x2 = Math.min(-1.5, x + .8 + roll() * 3.4), y2 = y + (roll() - .5) * 2.2
    const sag = .15 + roll() * .5, radius = .006 + roll() * .009
    const za = wallAt(x, y), zb = wallAt(x2, y2)
    if (za === null || zb === null || Math.abs(zb - za) > .6) continue
    line([[x, y, za - .02], [(x + x2) / 2, (y + y2) / 2 - sag, Math.min(za, zb) - .1 - roll() * .15], [x2, y2, zb - .02]], radius, flex)
  }

  // A white van at the kerb: its place and size follow the one in the photograph, about 23 m down the road.
  const parked = van()
  parked.position.set(-19.4, 0, -3.77)
  g.add(parked)
  const under = contactShadow(4.9, 2.3, .012)
  under.position.x = -21.45; under.position.z = -3.77
  g.add(under)

  // The City's own frontage carrying on west, beyond the model. The aerial photographs (P20, P21) show thin buildings
  // packed side by side, each its own height and colour, hung with cages and crowded with huts and aerials on top.
  {
    let n = 2903
    const r = () => (n = (n * 16807) % 2147483647) / 2147483647
    const walls = ['#7d715c', '#66645a', '#8b7a64', '#5d665c', '#9a8d74', '#6f5f55']
    const faces = walls.map((colour, i) => {
      const map = facadeTile(500 + i, colour)
      return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
    })
    const hut = new T.MeshLambertMaterial({ color: '#4c4a44' }), pole = new T.MeshLambertMaterial({ color: '#1f2022' })
    const glow = ['#ffe2a8', '#cfe8ff'].map(color => new T.MeshBasicMaterial({ color }))
    // [distance west of the lens, metres right of its axis, width of the cluster, height]
    // All of them stand beyond the block's west end (x -68): nearer than 84 m one stood on the pavement.
    const clusters: [number, number, number, number][] = [[84, -3, 11, 27], [98, 2, 9, 34], [112, 9, 12, 44], [124, 19, 13, 39], [138, 30, 11, 30], [148, 41, 15, 27], [160, 54, 17, 22]]
    for (const [d, right, width, height] of clusters) {
      for (let across = -width / 2; across < width / 2 - 1;) {
        const w = Math.min(width / 2 - across, 2.4 + r() * 3), h = height * (.78 + r() * .34), x = photo.x - d + r() * 5, z = photo.z - right - across - w / 2
        part(slab(-5, 5, 0, h, -w / 2, w / 2, 6.4, 6), faces[Math.floor(r() * faces.length)], x, 0, z)
        // Cages and balconies standing off the side that faces the viewer, unevenly.
        for (let y = 4; y < h - 2; y += 2.9) if (r() < .5) part(new T.BoxGeometry(.5 + r() * .5, 1.1 + r() * .5, w * (.4 + r() * .55)), r() < .5 ? hut : pole, x + 5.2, y, z + (r() - .5) * w * .3)
        for (let y = 3.5; y < h - 1; y += 2.9) if (r() < .22) part(new T.PlaneGeometry(.55 + r() * .5, .8), glow[r() < .6 ? 0 : 1], x + 5.01, y, z + (r() - .5) * w * .7, Math.PI / 2)
        // Its foot sits on the roof whatever height it drew.
        const hutLong = 2 + r() * 3, hutTall = 1 + r() * 1.8
        part(new T.BoxGeometry(hutLong, hutTall, w * (.4 + r() * .4)), hut, x + r() * 3, h + hutTall / 2, z)
        for (let k = 0; k < 2; k++) if (r() < .6) {
          const tall = 1.5 + r() * 3, ax = x + r() * 4, az = z + (r() - .5) * w
          part(new T.BoxGeometry(.06, tall, .06), pole, ax, h + tall / 2, az)
          part(new T.BoxGeometry(.06, .06, .9), pole, ax, h + tall, az)
        }
        across += w
      }
    }
  }
  return g
}
