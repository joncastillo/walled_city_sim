import * as T from 'three'
import { box } from '../../../../engine/objects'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { tag } from '../../../../engine/tag'
import { wearPaint, wearSheet } from './paper-wear'
import { noticeMaterial, noticeShape } from './no-bills'
import { claimed } from './wall-claims'
import { contactShadow } from '../../../components/vehicles/contact-shadow'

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
// What a tap on each sheet or scrawl is narrated as, in the order above and below. See game/documentary/lines/graffiti.json.
const sheetIds = ['paper-sale', 'paper-to-let', 'paper-new-film', 'paper-hiring', 'paper-appliances', 'paper-tonic', 'paper-no-bills', 'paper-missing']
const scrawlIds = ['scrawl-demolish', 'scrawl-water-fee', 'scrawl-to-let', 'scrawl-careful', 'scrawl-ask-upstairs']
const scrawls = [
  { text: '\u{62c6}', circle: true, color: '#b3261e' },
  { text: '\u{6c34}\u{8cbb}', circle: false, color: '#1d3f8c' },
  { text: '\u{51fa}\u{79df} 2' + '4' + '7' + '1' + '8' + '3' + '0', circle: false, color: '#bd2a22' },
  { text: '\u{5c0f}\u{5fc3}', circle: false, color: '#e8e0c8' },
  { text: '\u{554f}\u{6a13}\u{4e0a}', circle: false, color: '#1c1c1c' },
]

// Each kind of bill carries its own drawn matter besides the headline.
function drawn(x: CanvasRenderingContext2D, kind: number, s: typeof sheets[number]) {
  x.fillStyle = s.accent; x.strokeStyle = s.accent; x.lineWidth = 2
  if (kind === 7) {
    x.fillStyle = s.paper; x.fillRect(12, 140, 46, 44)
    x.strokeStyle = s.ink; x.lineWidth = 2; x.strokeRect(14, 141, 42, 42)
    x.fillStyle = '#4a4740'; x.beginPath(); x.arc(35, 158, 10, 0, 7); x.fill(); x.beginPath(); x.moveTo(18, 182); x.quadraticCurveTo(35, 156, 52, 182); x.fill()
    x.fillStyle = '#cfc9b8'; x.beginPath(); x.ellipse(35, 161, 6.5, 8, 0, 0, 7); x.fill()
    x.fillStyle = s.ink; for (let k = 0; k < 5; k++) x.fillRect(64, 144 + k * 8, 50 - (k % 2) * 12, 3)
  }
  if (kind === 5) {
    x.fillStyle = '#6a3a18'; x.fillRect(94, 74, 20, 62); x.fillRect(100, 58, 8, 16)
    x.fillStyle = s.accent; x.fillRect(99, 52, 10, 7); x.fillRect(94, 90, 20, 24)
    x.fillStyle = s.paper; x.fillRect(97, 96, 14, 3); x.fillRect(97, 103, 14, 2)
  }
  if (kind === 4) {
    x.fillRect(12, 62, 28, 24); x.fillStyle = s.paper; x.fillRect(15, 65, 18, 17); x.fillStyle = s.accent; x.fillRect(16, 86, 4, 6); x.fillRect(32, 86, 4, 6)
    x.beginPath(); x.arc(103, 72, 14, 0, 7); x.stroke(); x.fillRect(101, 86, 4, 18); x.fillRect(92, 104, 22, 4)
    for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(103 + Math.cos(k * 2.1) * 6, 72 + Math.sin(k * 2.1) * 6, 7, 3.5, k * 2.1, 0, 7); x.fill() }
  }
  if (kind === 3) {
    x.fillStyle = s.paper; x.fillRect(12, 142, 104, 40)
    x.strokeStyle = s.accent; x.lineWidth = 1
    for (let k = 0; k < 4; k++) x.strokeRect(12, 142 + k * 10, 104, 10)
    x.fillStyle = s.accent; x.font = '700 8px ' + FONT
    for (const [k, job] of ['\u{8eca}\u{8863}\u{5973}\u{5de5}', '\u{9eb5}\u{5ee0}\u{5b78}\u{5f92}', '\u{5e97}\u{54e1}', '\u{96dc}\u{5de5}'].entries()) { x.fillText(job, 44, 147 + k * 10); x.fillRect(84, 146 + k * 10, 24, 2) }
  }
  if (kind === 2) {
    for (const px of [10, 106]) { x.fillRect(px, 14, 12, 164); for (let y = 18; y < 176; y += 12) x.clearRect(px + 3, y, 6, 6) }
    x.fillStyle = '#2a1a16'
    for (const [px, r] of [[34, 10], [94, 9]] as const) { x.beginPath(); x.arc(px, 112, r, 0, 7); x.fill(); x.beginPath(); x.moveTo(px - 13, 168); x.quadraticCurveTo(px, 108, px + 13, 168); x.fill() }
  }
  if (kind === 1) {
    x.fillStyle = s.paper; x.fillRect(6, 148, 116, 38)
    x.fillStyle = s.ink
    for (let k = 0; k < 9; k++) {
      const px = 8 + k * 12.6
      x.fillRect(px, 148, 1, 38)
      x.save(); x.translate(px + 6.5, 167); x.rotate(-Math.PI / 2); x.font = '700 8px ' + FONT; x.fillText('247183', 0, 0); x.restore()
      if (k === 2 || k === 3 || k === 7) x.clearRect(px + 1, 150, 11, 44)
    }
  }
  if (kind === 0) {
    x.beginPath()
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, d = k % 2 ? 13 : 24; x.lineTo(98 + Math.cos(a) * d, 142 + Math.sin(a) * d) }
    x.fill()
    x.fillStyle = s.paper; x.font = '900 17px ' + FONT; x.fillText('$9', 98, 143)
    x.fillStyle = s.ink; x.font = '700 16px ' + FONT; x.fillText('$25', 32, 130); x.fillRect(17, 129, 30, 2)
  }
}

function poster(i: number, seed: number) {
  const s = sheets[i % sheets.length]
  if (sheetIds[i] === 'paper-no-bills') return noticeMaterial(s, FONT, seed)
  const r = random(seed), c = document.createElement('canvas')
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
  drawn(x, i % sheets.length, s)
  wearSheet(x, seed + 1)
  return mat(c)
}

// What surrounds each scrawl on its wall: drawn under or over the lettering, so no two read the same.
type Hand = (x: CanvasRenderingContext2D, colour: string, r: () => number) => void
const under: Hand[] = []
const over: Hand[] = []

over[4] = (x, colour) => {
  // A hand points the way up the stair.
  x.strokeStyle = colour; x.lineWidth = 6; x.lineCap = 'round'
  x.beginPath(); x.moveTo(232, 100); x.quadraticCurveTo(246, 70, 234, 28); x.moveTo(224, 42); x.lineTo(234, 24); x.lineTo(245, 40); x.stroke()
}

over[3] = (x, colour, r) => {
  // Chalk: a warning triangle beside the words and grains that did not take.
  x.strokeStyle = colour; x.lineWidth = 4; x.lineJoin = 'round'
  x.beginPath(); x.moveTo(30, 34); x.lineTo(52, 74); x.lineTo(8, 74); x.closePath(); x.stroke()
  x.fillStyle = colour; x.fillRect(28, 47, 4, 14); x.fillRect(28, 65, 4, 4)
  for (let k = 0; k < 260; k++) x.fillRect(20 + r() * 216, 20 + r() * 92, 1, 1)
}

under[0] = (x, _, r) => {
  // An older scrawl limewashed out before the order to pull down was painted.
  x.fillStyle = '#d8d2c0a8'; x.beginPath()
  for (let k = 0; k < 14; k++) x.lineTo(128 + Math.cos(k / 14 * 6.28) * (68 + r() * 22), 64 + Math.sin(k / 14 * 6.28) * (48 + r() * 14))
  x.fill()
  x.fillStyle = '#4a443a40'; for (let k = 0; k < 5; k++) x.fillRect(78 + k * 22, 42 + r() * 30, 14, 5)
}

over[2] = (x, colour) => {
  // Boxed in one quick pass, with an arrow to the door.
  x.strokeStyle = colour; x.lineWidth = 4; x.lineJoin = 'round'
  x.beginPath(); x.moveTo(10, 34); x.lineTo(246, 28); x.lineTo(249, 96); x.lineTo(7, 101); x.lineTo(12, 38); x.stroke()
  x.beginPath(); x.moveTo(168, 115); x.lineTo(226, 112); x.moveTo(213, 104); x.lineTo(228, 112); x.lineTo(215, 122); x.stroke()
}

over[1] = (x, colour, r) => {
  // The collector's note: an underline, the floor and a tally of months owing.
  x.strokeStyle = colour; x.lineCap = 'round'; x.lineWidth = 5
  x.beginPath(); x.moveTo(44, 108); x.quadraticCurveTo(128, 116, 206, 104); x.stroke()
  x.lineWidth = 3
  for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(216 + k * 7, 30 + r() * 4); x.lineTo(213 + k * 7, 58 + r() * 4); x.stroke() }
  x.beginPath(); x.moveTo(209, 52); x.lineTo(242, 36); x.stroke()
  x.font = 'bold 26px sans-serif'; x.fillStyle = colour; x.fillText('3/F', 28, 30)
}

// Scrawls written by hand, one character at a time: each leans, sits and swells on its own, unlike a typed line.
const hand: Record<number, boolean> = { 4: true, 3: true, 2: true, 1: true, 0: true,}

// Flecks thrown off the brush round the writing.
function flecks(x: CanvasRenderingContext2D, colour: string, r: () => number) {
  x.fillStyle = colour
  for (let k = 0; k < 90; k++) { x.beginPath(); x.arc(128 + (r() - .5) * 190 * (.5 + r() * .6), 64 + (r() - .5) * 110, .4 + r() ** 3 * 2.6, 0, 7); x.fill() }
}

function byHand(x: CanvasRenderingContext2D, text: string, size: number, r: () => number) {
  const chars = [...text], wide = chars.map(ch => x.measureText(ch).width), total = wide.reduce((a, b) => a + b, 0)
  const fit = Math.min(1, 208 / total)
  let at = 128 - total * fit / 2
  for (const [k, ch] of chars.entries()) {
    x.save()
    x.translate(at + wide[k] * fit / 2, 64 + (r() - .5) * size * .14)
    x.rotate((r() - .5) * .2)
    const swell = .9 + r() * .18
    x.scale(fit * swell, swell)
    // The loaded brush or nozzle dragged: the stroke laid several times along a short path.
    x.lineWidth = size * .006; x.lineJoin = 'round'
    for (let n = 0; n < 3; n++) { x.globalAlpha = n ? .45 : .92; x.strokeText(ch, n * .9, n * .5); x.fillText(ch, n * .9, n * .5) }
    x.restore()
    at += wide[k] * fit
  }
  x.globalAlpha = 1
}

// Runs that hang from the foot of a painted stroke, thinning on the way down to a bead where the paint stopped.
const dripping = new Set([0, 1, 2, 4])
function drips(x: CanvasRenderingContext2D, colour: string, r: () => number) {
  const paint = x.getImageData(0, 0, 512, 256).data
  x.fillStyle = colour
  for (let k = 0, run = 0; k < 40 && run < 7; k++) {
    const px = 36 + r() * 184
    let foot = 108
    while (foot > 30 && paint[(Math.floor(foot * 2) * 512 + Math.floor(px * 2)) * 4 + 3] < 180) foot--
    if (foot <= 30) continue
    run++
    const wide = 1 + r() * 1.3, long = 7 + r() ** 2 * 30
    x.beginPath(); x.moveTo(px - wide, foot - 2); x.lineTo(px + wide, foot - 2); x.lineTo(px + wide * .35, foot + long); x.lineTo(px - wide * .35, foot + long); x.fill()
    x.beginPath(); x.arc(px, foot + long, wide * .75, 0, 7); x.fill()
  }
}

function scrawl(i: number, seed: number) {
  const g = scrawls[i % scrawls.length], r = random(seed), c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const x = c.getContext('2d')!
  x.scale(2, 2)
  under[i % scrawls.length]?.(x, g.color, r)
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillStyle = g.color; x.strokeStyle = g.color
  const size = g.text.length > 3 ? 54 : g.text.length > 1 ? 82 : 100
  x.font = '900 ' + size + 'px ' + FONT
  // Two offset passes read as an uneven brush or spray line.
  if (hand[i % scrawls.length]) byHand(x, g.text, size, random(seed + 7))
  else { x.globalAlpha = .85; x.fillText(g.text, 128 + 1.5, 64 + 1); x.globalAlpha = .6; x.fillText(g.text, 128 - 1.5, 64 - 1) }
  x.globalAlpha = 1
  if (g.circle) { x.lineWidth = 6; x.beginPath(); x.ellipse(128, 64, 52, 54, 0, 0, Math.PI * 2 * .94); x.stroke() }
  // Paint runs below the strokes.
  if (dripping.has(i % scrawls.length)) drips(x, g.color, r)
  else for (let k = 0; k < 6; k++) { const px = 40 + r() * 176; x.fillRect(px, 70 + r() * 20, 2 + r(), 12 + r() * 36) }
  over[i % scrawls.length]?.(x, g.color, r)
  if (i % scrawls.length === 0) flecks(x, g.color, r)
  if (i % scrawls.length === 1) flecks(x, g.color, r)
  if (i % scrawls.length === 2) flecks(x, g.color, r)
  if (i % scrawls.length === 3) flecks(x, g.color, r)
  if (i % scrawls.length === 4) flecks(x, g.color, r)
  // Dry bristles and the wall's pits break up the strokes.
  x.save(); x.globalCompositeOperation = 'destination-out'
  for (let k = 0; k < 90; k++) { x.strokeStyle = 'rgba(0,0,0,' + (.25 + r() * .5) + ')'; x.lineWidth = .6 + r(); const px = r() * 256, py = r() * 128; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 6 + r() * 22, py - 2 - r() * 5); x.stroke() }
  x.restore()
  wearPaint(x, seed + 1)
  return mat(c)
}

function mat(c: HTMLCanvasElement) {
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })
}

// The paste brushed past the sheet's edges: a damp, yellow-brown stain on the wall round it.
function pasteStain() {
  const r = random(77), c = document.createElement('canvas')
  c.width = 128; c.height = 192
  const x = c.getContext('2d')!
  x.filter = 'blur(5px)'
  x.fillStyle = 'rgba(54,42,22,.42)'
  x.fillRect(13, 15, 102, 162)
  // Brush strokes running out from the edges, and drips below.
  for (let i = 0; i < 46; i++) {
    const side = i % 4, a = r()
    x.fillStyle = 'rgba(62,48,24,' + (.12 + r() * .25) + ')'
    x.beginPath()
    x.ellipse(side < 2 ? 14 + a * 100 : side === 2 ? 14 : 114, side === 0 ? 16 : side === 1 ? 176 : 16 + a * 160, 3 + r() * 8, 3 + r() * 10, 0, 0, Math.PI * 2)
    x.fill()
  }
  for (let i = 0; i < 5; i++) x.fillRect(18 + r() * 90, 170, 3, 8 + r() * 14)
  return mat(c)
}

// A pasted sheet is never flat: it ripples where the paste is thick and one corner has come away from the wall.
function sheetShape(w: number, h: number, seed: number) {
  const g = new T.PlaneGeometry(w, h, low ? 4 : 8, low ? 6 : 12), p = g.attributes.position, r = random(seed)
  const cx = r() < .5 ? -1 : 1, cy = r() < .7 ? -1 : 1, lift = .02 + r() * .045, phase = r() * 6
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2
    const corner = Math.max(0, (u * cx + v * cy - .9) / 1.1)
    p.setZ(i, lift * corner * corner + .0022 * (1 + Math.sin(u * 7 + v * 3 + phase) * Math.sin(v * 9 - u * 2 + phase)))
  }
  g.computeVertexNormals()
  return g
}

let stain: T.MeshLambertMaterial | null = null
let noticePaste: T.MeshLambertMaterial | null = null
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
  const notices: T.Box3[] = []
  const put = (list: T.MeshLambertMaterial[], ids: string[], i: number, u: number, y: number, w: number, h: number, out: number, tilt = 0) => {
    const sheet = list === posters
    const notice = ids[i] === 'paper-no-bills'
    const seed = Math.round(u * 997 + y * 131) + face.seed
    const shape = notice ? noticeShape(w, seed) : sheet ? sheetShape(w, h, seed) : new T.PlaneGeometry(w, h)
    const d = tag(new T.Mesh(shape, list[i]), ids[i])
    // Not across a door or window already built there.
    const ends = [-w / 2, w / 2].map((v, k) => { const [ex, ez] = face.at(u + v, out); return new T.Vector3(ex, y + (k ? h : -h) / 2, ez) })
    if (claimed(new T.Box3().setFromPoints(ends).expandByScalar(-.1))) return
    // Keep both layers behind the other posters, whose paste starts at 5 mm.
    if (notice) out = .0014
    const [x, z] = face.at(u, out)
    d.position.set(x, y, z)
    d.rotation.set(0, face.yaw, tilt)
    if (notice) {
      const bounds = new T.Box3().setFromObject(d).expandByScalar(.06)
      if (notices.some(other => other.intersectsBox(bounds))) return
      notices.push(bounds)
    }
    d.userData.paper = true
    decals.push(d)
    if (!sheet) return
    const [bx, bz] = face.at(u, notice ? .0007 : out - .007)
    const patch = notice ? new T.PlaneGeometry(w * 1.13, h * 1.1) : new T.PlaneGeometry(w * 1.2, h * 1.16)
    stain ??= pasteStain()
    // The shared decal bias can pull the stain through depth-writing paper at an angle.
    if (notice && !noticePaste) {
      noticePaste = stain.clone()
      noticePaste.polygonOffset = false
    }
    const under = new T.Mesh(patch, notice ? noticePaste! : stain)
    under.position.set(bx, y - h * .01, bz)
    under.rotation.copy(d.rotation)
    decals.push(under)
  }
  const area = Math.max(0, L - 1.6)
  const nPoster = Math.min(low ? 2 : 4, Math.floor(area / (low ? 5 : 2.8) * (.6 + r() * .8) + .5))
  for (let k = 0; k < nPoster; k++) {
    const u = (r() - .5) * area
    if (clear(u)) continue
    const w = .4 + r() * .35, y = 1.2 + r() * 1.1, i = Math.floor(r() * posters!.length)
    put(posters!, sheetIds, i, u, y, w, w * 1.5, .012 + k * .002, (r() - .5) * .12)
    // Now and then a second sheet pasted half over the first.
    if (!low && r() < .25) put(posters!, sheetIds, Math.floor(r() * posters!.length), u + (r() - .4) * .3, y + (r() - .5) * .3, w * .9, w * 1.35, .018, (r() - .5) * .2)
  }
  const nScrawl = Math.min(low ? 1 : 2, Math.floor(area / (low ? 8 : 4.5) * (.5 + r() * .8) + .4))
  for (let k = 0; k < nScrawl; k++) {
    const u = (r() - .5) * area
    if (clear(u)) continue
    put(scrawls2!, scrawlIds, Math.floor(r() * scrawls2!.length), u, 1.0 + r() * 1.4, .9 + r() * .6, .45 + r() * .3, .019, (r() - .5) * .08)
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
  // A worn granite step before the door, its soft shade on the ground round it.
  box(g, [0, .05, .17], [w + .26, .1, .2], new T.MeshLambertMaterial({ color: '#77736a' }))
  box(g, [0, .102, .17], [w * .6, .004, .19], new T.MeshLambertMaterial({ color: '#8d887c' }))
  const shade = contactShadow(w + .7, .55, .006)
  shade.position.z = .24
  g.add(shade)
  // Either two framed panels, or a louvred top over one panel. Mouldings stand proud of a field of the leaf's colour.
  const panel = (y: number, high: number) => {
    for (const e of [-1, 1]) {
      box(g, [0, y + e * high / 2, .03], [w - .22, .034, .022], frame)
      box(g, [e * (w - .254) / 2, y, .03], [.034, high, .022], frame)
    }
    box(g, [0, y, .027], [w - .34, high - .12, .016], wood)
  }
  if (r() < .5) for (const y of [.55, 1.45]) panel(y, .6)
  else {
    panel(.55, .6)
    for (let k = 0; k < 7; k++) box(g, [0, 1.3 + k * .08, .029], [w - .22, .026, .022], frame).rotation.x = .5
  }
  // Lever handle on its back plate, a hasp with padlock, the letter slot, hinges and a tin kick plate.
  const iron = new T.MeshLambertMaterial({ color: '#55534c' }), tin = new T.MeshLambertMaterial({ color: '#6e6a5e' })
  box(g, [w / 2 - .07, 1.0, .03], [.045, .2, .014], brass)
  box(g, [w / 2 - .11, 1.03, .055], [.12, .022, .022], brass)
  box(g, [w / 2 - .045, 1.2, .03], [.1, .03, .012], iron)
  box(g, [w / 2 - .02, 1.145, .045], [.05, .06, .022], brass)
  box(g, [0, .98, .03], [.24, .06, .01], brass)
  box(g, [0, .98, .037], [.18, .012, .004], frame)
  for (const y of [.25, 1.05, 1.82]) box(g, [-w / 2 + .012, y, .03], [.03, .11, .02], iron)
  box(g, [0, .15, .026], [w - .06, .17, .01], tin)
  for (let k = -3; k <= 3; k++) for (const y of [.085, .215]) box(g, [k * .12, y, .033], [.012, .012, .006], iron)
  return g
}
