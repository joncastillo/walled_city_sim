import * as T from 'three'
import { box } from '../../../engine/objects'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'

// Pasted posters and painted graffiti on lane and road faces, as small alpha-cut canvas decals (study-0, study-4, moma96,
// blue5, city3). All text is made up. The Low tier gets fewer sheets and fewer variants, and every sheet is shared by material
// so the merged detail group draws them in a handful of calls.
const low = tier === 'low'
const FONT = '"Microsoft JhengHei", "PingFang HK", "Noto Sans CJK TC", "Noto Sans TC", sans-serif'

const sheets: { text: string[], paper: string, ink: string, accent: string }[] = [
  { text: ['\u{5927}', '\u{6e1b}', '\u{50f9}'], paper: '#d9c34a', ink: '#a3241c', accent: '#2a2a2a' },
  { text: ['\u{51fa}', '\u{79df}'], paper: '#e8dfc8', ink: '#1d1d1d', accent: '#a3241c' },
  { text: ['\u{65b0}', '\u{7247}', '\u{4e0a}', '\u{6620}'], paper: '#c8402f', ink: '#f2e6b6', accent: '#f2e6b6' },
  { text: ['\u{62db}', '\u{5de5}'], paper: '#e6e1d4', ink: '#b52a20', accent: '#1d1d1d' },
  { text: ['\u{5bb6}', '\u{96fb}', '\u{7279}', '\u{50f9}'], paper: '#4c7fa8', ink: '#f4f0dc', accent: '#e8c33a' },
  { text: ['\u{9192}', '\u{795e}', '\u{6c34}'], paper: '#dcd0a8', ink: '#2a4a38', accent: '#a3241c' },
  { text: ['\u{4e0d}', '\u{51c6}', '\u{8cbc}', '\u{7d19}'], paper: '#eeeeee', ink: '#8a1c18', accent: '#8a1c18' },
  { text: ['\u{5c0b}', '\u{4eba}'], paper: '#cfc9b8', ink: '#222222', accent: '#222222' },
]
const scrawls = [
  { text: '\u{62c6}', circle: true, color: '#b3261e' },
  { text: '\u{6c34}\u{8cbb}', circle: false, color: '#1d3f8c' },
  { text: '\u{51fa}\u{79df} 2' + '4' + '7' + '1' + '8' + '3' + '0', circle: false, color: '#bd2a22' },
  { text: '\u{5c0f}\u{5fc3}', circle: false, color: '#e8e0c8' },
  { text: '\u{554f}\u{6a13}\u{4e0a}', circle: false, color: '#1c1c1c' },
]

function poster(i: number, seed: number) {
  const s = sheets[i % sheets.length], r = random(seed), c = document.createElement('canvas')
  c.width = 128; c.height = 192
  const x = c.getContext('2d')!
  x.fillStyle = s.paper
  x.fillRect(0, 0, 128, 192)
  x.strokeStyle = s.ink; x.lineWidth = 4
  x.strokeRect(5, 5, 118, 182)
  x.fillStyle = s.ink
  x.textAlign = 'center'; x.textBaseline = 'middle'
  const big = s.text.length > 2 ? 40 : 58
  s.text.forEach((ch, k) => { x.font = '900 ' + big + 'px ' + FONT; x.fillText(ch, 64, 22 + big / 2 + k * big * .98) })
  x.fillStyle = s.accent
  for (let k = 0; k < 4; k++) x.fillRect(14 + r() * 8, 150 + k * 9, 60 + r() * 40, 3)
  // Fold creases, a sun-faded band and a brown water run.
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, 128, 70 * r())
  x.fillStyle = 'rgba(40,30,20,.22)'; x.fillRect(0, 96, 128, 1.5)
  const run = x.createLinearGradient(0, 0, 0, 192)
  run.addColorStop(0, 'rgba(70,48,28,0)'); run.addColorStop(1, 'rgba(70,48,28,' + (.2 + r() * .3) + ')')
  x.fillStyle = run; x.fillRect(0, 0, 128, 192)
  // Torn: a bitten corner, a ragged lower edge and a strip peeled away.
  x.globalCompositeOperation = 'destination-out'
  const corner = r() * 4 | 0, cx = corner & 1 ? 128 : 0, cy = corner & 2 ? 192 : 0
  x.beginPath(); x.moveTo(cx, cy)
  for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI / 2; x.lineTo(cx + (cx ? -1 : 1) * Math.cos(a) * (18 + r() * 34), cy + (cy ? -1 : 1) * Math.sin(a) * (18 + r() * 34)) }
  x.closePath(); x.fill()
  x.beginPath(); x.moveTo(0, 192)
  for (let k = 0; k <= 16; k++) x.lineTo(k * 8, 192 - r() * (r() < .5 ? 30 : 8))
  x.lineTo(128, 192); x.closePath(); x.fill()
  if (r() < .6) { x.beginPath(); x.moveTo(r() * 90, 0); x.lineTo(r() * 90 + 30, 0); x.lineTo(r() * 90 + 20, 70 * r() + 40); x.lineTo(r() * 90, 50 * r()); x.closePath(); x.fill() }
  return mat(c)
}

function scrawl(i: number, seed: number) {
  const g = scrawls[i % scrawls.length], r = random(seed), c = document.createElement('canvas')
  c.width = 256; c.height = 128
  const x = c.getContext('2d')!
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillStyle = g.color; x.strokeStyle = g.color
  const size = g.text.length > 3 ? 54 : g.text.length > 1 ? 82 : 100
  x.font = '900 ' + size + 'px ' + FONT
  // Two offset passes read as an uneven brush or spray line.
  x.globalAlpha = .85; x.fillText(g.text, 128 + 1.5, 64 + 1); x.globalAlpha = .6; x.fillText(g.text, 128 - 1.5, 64 - 1)
  x.globalAlpha = 1
  if (g.circle) { x.lineWidth = 6; x.beginPath(); x.ellipse(128, 64, 52, 54, 0, 0, Math.PI * 2 * .94); x.stroke() }
  // Paint runs below the strokes.
  for (let k = 0; k < 6; k++) { const px = 40 + r() * 176; x.fillRect(px, 70 + r() * 20, 2 + r(), 12 + r() * 36) }
  // Worn: patches scraped back to the wall.
  x.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < 14; k++) { x.globalAlpha = .4 + r() * .5; x.beginPath(); x.arc(r() * 256, r() * 128, 3 + r() * 10, 0, 7); x.fill() }
  return mat(c)
}

function mat(c: HTMLCanvasElement) {
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
}

let posters: T.MeshLambertMaterial[] | null = null, scrawls2: T.MeshLambertMaterial[] | null = null
function stock() {
  posters ??= Array.from({ length: low ? 4 : 8 }, (_, i) => poster(i, 300 + i * 17))
  scrawls2 ??= Array.from({ length: low ? 3 : 5 }, (_, i) => scrawl(i, 500 + i * 11))
}

// One wall face. at(u, out) puts a point u along the face and out from it; yaw turns a plane to face outward. A road face passes
// the width of its shop opening so nothing is pasted across it. Uses its own random stream, so the rest of the block is unchanged.
export function wallPapers(decals: T.Mesh[], face: { at: (u: number, out: number) => [number, number], yaw: number, L: number, seed: number, opening?: number }) {
  stock()
  const r = random(8800 + face.seed * 13), { L } = face
  const clear = (u: number) => face.opening !== undefined && Math.abs(u) < face.opening / 2 + .3
  const put = (m: T.MeshLambertMaterial, u: number, y: number, w: number, h: number, out: number, tilt = 0) => {
    const d = new T.Mesh(new T.PlaneGeometry(w, h), m)
    const [x, z] = face.at(u, out)
    d.position.set(x, y, z)
    d.rotation.set(0, face.yaw, tilt)
    d.userData.paper = true
    decals.push(d)
  }
  const area = Math.max(0, L - 1.6)
  const nPoster = Math.min(low ? 2 : 4, Math.floor(area / (low ? 5 : 2.8) * (.6 + r() * .8) + .5))
  for (let k = 0; k < nPoster; k++) {
    const u = (r() - .5) * area
    if (clear(u)) continue
    const w = .4 + r() * .35, y = 1.2 + r() * 1.1, m = posters![Math.floor(r() * posters!.length)]
    put(m, u, y, w, w * 1.5, .025 + k * .002, (r() - .5) * .12)
    // Now and then a second sheet pasted half over the first.
    if (!low && r() < .25) put(posters![Math.floor(r() * posters!.length)], u + (r() - .4) * .3, y + (r() - .5) * .3, w * .9, w * 1.35, .03, (r() - .5) * .2)
  }
  const nScrawl = Math.min(low ? 1 : 2, Math.floor(area / (low ? 8 : 4.5) * (.5 + r() * .8) + .4))
  for (let k = 0; k < nScrawl; k++) {
    const u = (r() - .5) * area
    if (clear(u)) continue
    put(scrawls2![Math.floor(r() * scrawls2!.length)], u, 1.0 + r() * 1.4, .9 + r() * .6, .45 + r() * .3, .035, (r() - .5) * .08)
  }
}

// A door in the open side of a road shop opening, beside the pushed-back gate (study-4, city3): a framed leaf, panels or a louvred
// vent, a handle and a threshold step. Local frame: x along the face, +z out of the wall, origin at the foot of the door's middle.
const leaves = ['#5a3f2a', '#3f5a48', '#6b5a3a', '#4a4f55']
export function streetDoor(seed: number) {
  const g = new T.Group(), r = random(9100 + seed), tone = leaves[Math.floor(r() * leaves.length)]
  const wood = new T.MeshLambertMaterial({ color: tone }), frame = new T.MeshLambertMaterial({ color: '#2d2b27' }), brass = new T.MeshLambertMaterial({ color: '#a58a4a' })
  const w = .86, h = 2.05
  box(g, [0, h / 2, 0], [w, h, .04], wood)
  for (const e of [-1, 1]) box(g, [e * (w / 2 + .04), (h + .08) / 2, -.005], [.08, h + .08, .07], frame)
  box(g, [0, h + .04, -.005], [w + .16, .08, .07], frame)
  box(g, [0, .03, .04], [w + .16, .06, .14], frame)
  if (r() < .5) for (const y of [.55, 1.45]) box(g, [0, y, .025], [w - .24, .6, .012], frame)
  else for (let k = 0; k < 7; k++) box(g, [0, 1.3 + k * .08, .026], [w - .22, .02, .014], frame)
  box(g, [w / 2 - .08, 1.0, .05], [.03, .12, .03], brass)
  return g
}
