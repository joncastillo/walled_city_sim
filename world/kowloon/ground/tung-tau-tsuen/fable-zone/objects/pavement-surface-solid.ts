import { blot, FONT, painted, random, speckle, type Rect } from './lot-9-kit'
import { cracks, macadam, wear } from './road-surface-paint'
import { clipped, ink, pick, type C, type R } from './pavement-surface-brush'

// The solid layers of the pavement: what was laid into it (cement, broken slabs, a tar patch) and the skins of the
// things that lie on it (iron covers, paper, a fruit box, cans). Rectangles are in pixels of each drawing.

// --- Laid into the pavement ---
export const laid = {
  trench: [0, 0, 1024, 150] as Rect, trenchOld: [0, 154, 1024, 150] as Rect,
  stub: [0, 308, 300, 300] as Rect, mortar: [304, 308, 300, 300] as Rect, brokenA: [608, 308, 208, 208] as Rect, brokenB: [816, 308, 208, 208] as Rect,
  sunk: [608, 520, 416, 208] as Rect, tar: [0, 612, 300, 200] as Rect, footing: [304, 612, 300, 200] as Rect, apron: [0, 816, 1024, 204] as Rect,
}
// Hand-floated cement: sandy, blotched by damp, with the sweep of the trowel still in it.
function cement(c: C, rect: Rect, r: R, ground: string, sweep = 26) {
  const [x, y, w, h] = rect
  c.fillStyle = ground; c.fillRect(x, y, w, h)
  speckle(c, x, y, w, h, r, w * h / 14, ['rgba(255,255,255,.08)', 'rgba(0,0,0,.12)', 'rgba(120,104,80,.1)'], 2)
  for (let i = 0; i < w * h / 5200; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 20 + r() * 50, r() < .55 ? 'rgba(0,0,0,.09)' : 'rgba(210,204,190,.08)', false)
  clipped(c, rect, () => {
    for (let i = 0; i < sweep; i++) { c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.08)'; c.lineWidth = 1 + r() * 2; c.beginPath(); c.arc(x + r() * w, y + h * (1.2 + r() * 2), h * (1.3 + r() * 2), Math.PI * 1.25, Math.PI * 1.75); c.stroke() }
    for (let i = 0; i < w * h / 900; i++) { c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(x + r() * w, y + r() * h, 1 + r(), 1 + r()) }
  })
}
// The dark line of dirt where a patch meets the old slabs.
function rim(c: C, [x, y, w, h]: Rect, r: R, inset: number, alpha = .5) {
  c.strokeStyle = ink('24,22,18', alpha); c.lineWidth = 2; c.beginPath()
  const side = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 14); for (let i = 0; i <= n; i++) c.lineTo(x0 + (x1 - x0) * i / n + (r() - .5) * 2.4, y0 + (y1 - y0) * i / n + (r() - .5) * 2.4) }
  side(x + inset, y + inset, x + w - inset, y + inset); side(x + w - inset, y + inset, x + w - inset, y + h - inset); side(x + w - inset, y + h - inset, x + inset, y + h - inset); side(x + inset, y + h - inset, x + inset, y + inset)
  c.stroke()
}
// One precast slab, 0.5 m square, seen from above with its joints.
function slab(c: C, rect: Rect, r: R, tone: string) {
  const [x, y, w, h] = rect
  c.fillStyle = '#44443e'; c.fillRect(x, y, w, h)
  c.fillStyle = tone; c.fillRect(x + 4, y + 4, w - 8, h - 8)
  speckle(c, x + 5, y + 5, w - 10, h - 10, r, w * h / 10, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.14)', 'rgba(0,0,0,.08)'], 2)
  for (let i = 0; i < 12; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 16 + r() * 40, r() < .6 ? 'rgba(0,0,0,.1)' : 'rgba(200,196,186,.07)', false)
}
// A crack through a slab, wide enough to have a dark bottom and a chipped, pale lip.
function fracture(c: C, r: R, points: [number, number][]) {
  const path = () => { c.beginPath(); points.forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py)) }
  c.lineJoin = 'round'
  path(); c.strokeStyle = 'rgba(190,186,176,.22)'; c.lineWidth = 5; c.stroke()
  path(); c.strokeStyle = '#1c1b18'; c.lineWidth = 2; c.stroke()
  for (const [px, py] of points) if (r() < .5) { c.fillStyle = '#1c1b18'; c.beginPath(); c.arc(px + (r() - .5) * 3, py + (r() - .5) * 3, 1 + r() * 1.7, 0, 7); c.fill() }
}
const wander = (r: R, x0: number, y0: number, x1: number, y1: number, n = 7, by = 9): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n + (i && i < n ? (r() - .5) * by : 0), y0 + (y1 - y0) * i / n + (i && i < n ? (r() - .5) * by : 0)])

// The breaks of the slab broken in four, as shares of its square (0 to 1, from the top left of its drawing): four
// wandering lines from where the wheel bore down out to the left, top, right and bottom edges. The painter draws
// them and the builder cuts the slab's pieces along them.
export const BROKEN = { mid: [.46, .55] as [number, number], gone: [[1, .69], [.9, .81], [.79, .86], [.7, 1]] as [number, number][] }
let lines: [number, number][][] | undefined
export function brokenLines() {
  if (lines) return lines
  const r = random(77), [mx, my] = BROKEN.mid
  return lines = ([[0, .62], [.38, 0], [1, .4], [.6, 1]] as const).map(([ex, ey]) => Array.from({ length: 8 }, (_, i): [number, number] => {
    const t = i / 7, wobble = i && i < 7 ? .045 : 0
    return [mx + (ex - mx) * t + (r() - .5) * wobble, my + (ey - my) * t + (r() - .5) * wobble]
  }))
}

function laidPieces(c: C) {
  const r = random(311)
  c.clearRect(0, 0, 1024, 1024)
  // A trench across the pavement for a water pipe (3.4 m by 0.5 m), made good in cement instead of slabs. Whoever
  // floated it scratched the year in before it set. Invented: the trench and the date.
  cement(c, laid.trench, r, '#77746a')
  for (let i = 0; i < 150; i++) blot(c, 0, 0, r() * 1024, r() * 150, 14 + r() * 40, 'rgba(24,22,18,.09)', false)
  { const [x, y, w, h] = laid.trench
    c.save(); c.translate(x + w * .3, y + h * .56); c.rotate(-.05); c.font = 'italic 44px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(40,38,32,.75)'; c.strokeText('1986', 0, 0); c.lineWidth = 1; c.strokeStyle = 'rgba(220,216,204,.35)'; c.strokeText('1986', 1.6, 1.6); c.restore()
    // The sole of a plimsoll that crossed it too soon.
    c.save(); c.translate(x + w * .62, y + h * .5); c.rotate(.5); c.fillStyle = 'rgba(40,38,32,.3)'; c.beginPath(); c.ellipse(0, -18, 15, 26, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, 26, 12, 14, 0, 0, 7); c.fill()
    c.strokeStyle = 'rgba(150,146,134,.5)'; c.lineWidth = 1.5; for (let k = -40; k < 40; k += 6) { c.beginPath(); c.moveTo(-12, k); c.lineTo(12, k + 3); c.stroke() } c.restore()
    cracks(c, laid.trench, r, 5, 'rgba(22,20,18,.6)'); rim(c, laid.trench, r, 4); wear(c, laid.trench, r, 0, 130, undefined, 4) }
  // An older reinstatement along the kerb (3.4 m by 0.5 m): darker, its sand washed out so the stone shows.
  cement(c, laid.trenchOld, r, '#6c6a62', 8)
  { const [x, y, w, h] = laid.trenchOld
    speckle(c, x, y, w, h, r, 5200, ['rgba(160,154,140,.5)', 'rgba(40,38,34,.5)', 'rgba(120,110,96,.45)'], 4)
    cracks(c, laid.trenchOld, r, 12, 'rgba(18,17,15,.7)'); rim(c, laid.trenchOld, r, 4, .7); wear(c, laid.trenchOld, r, 0, 160, undefined, 5) }
  // Where a post once stood (0.5 m square): a square of cement with the sawn stub of the tube rusting in the middle.
  cement(c, laid.stub, r, '#74716a')
  { const [x, y, w, h] = laid.stub, cx = x + w / 2, cy = y + h / 2
    blot(c, 0, 0, cx, cy - 20, 90, 'rgba(120,64,28,.34)', false)
    c.strokeStyle = '#5a3018'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, 30, 0, 7); c.stroke()
    c.strokeStyle = '#8a5028'; c.lineWidth = 3; c.beginPath(); c.arc(cx - 1, cy - 1, 31, 0, 7); c.stroke()
    c.fillStyle = '#1a1714'; c.beginPath(); c.arc(cx, cy, 25, 0, 7); c.fill()
    for (let i = 0; i < 14; i++) { c.fillStyle = pick(r, ['#4a4030', '#b9b3a2', '#3a342a']); c.fillRect(cx - 16 + r() * 30, cy - 16 + r() * 30, 3 + r() * 5, 2 + r() * 3) }
    cracks(c, laid.stub, r, 4, 'rgba(22,20,18,.6)'); rim(c, laid.stub, r, 5); wear(c, laid.stub, r, 0, 60, undefined, 5) }
  // Mortar tipped out of a barrow and left to set (0.6 m): a pale crust with a broken edge.
  clipped(c, laid.mortar, () => {
    const [x, y, w, h] = laid.mortar
    cement(c, laid.mortar, r, '#8f8b7e', 4)
    c.globalCompositeOperation = 'destination-in'; c.beginPath()
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, k = .33 + Math.sin(a * 3 + 1) * .05 + Math.sin(a * 7) * .03 + r() * .06; c.lineTo(x + w / 2 + Math.cos(a) * w * k, y + h / 2 + Math.sin(a) * h * k * .8) }
    c.fill(); c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 60; i++) { const a = r() * 6.3, d = .36 + r() * .1; c.fillStyle = '#8f8b7e'; c.beginPath(); c.arc(x + w / 2 + Math.cos(a) * w * d, y + h / 2 + Math.sin(a) * h * d * .8, 1 + r() * 5, 0, 7); c.fill() }
  })
  // A slab broken in four by a lorry mounting the kerb (0.5 m), one corner gone and filled with dirt.
  slab(c, laid.brokenA, r, '#62615c')
  { const [x, y, w, h] = laid.brokenA, mx = x + w * .46, my = y + h * .55
    clipped(c, laid.brokenA, () => {
      // Each piece has settled its own way and takes the light differently.
      c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(x + 5, y + 5, mx - x - 5, my - y - 5); c.fillStyle = 'rgba(255,255,255,.06)'; c.fillRect(mx, my, x + w - mx - 5, y + h - my - 5)
      // The four breaks are drawn where the slab's modelled pieces meet (brokenLines), so paint and relief agree.
      for (const line of brokenLines()) fracture(c, r, line.map(([u, v]) => [x + u * w, y + v * h]))
      c.fillStyle = '#25221d'; c.beginPath(); c.moveTo(x + w - 5, y + h - 5); c.lineTo(x + w - 62, y + h - 5); c.lineTo(x + w - 44, y + h - 30); c.lineTo(x + w - 20, y + h - 40); c.lineTo(x + w - 5, y + h - 64); c.fill()
      speckle(c, x + w - 62, y + h - 60, 56, 54, r, 420, ['#4a463c', '#6a665c', '#1a1814', '#55603a', '#3a362e'], 2)
    }) }
  // A slab with a spalled corner and a star of cracks where something heavy was dropped (0.5 m).
  slab(c, laid.brokenB, r, '#666560')
  { const [x, y, w, h] = laid.brokenB, mx = x + w * .6, my = y + h * .42
    clipped(c, laid.brokenB, () => {
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + r() * .4, d = 50 + r() * 90; fracture(c, r, wander(r, mx, my, mx + Math.cos(a) * d, my + Math.sin(a) * d, 5, 7)) }
      blot(c, 0, 0, mx, my, 22, 'rgba(210,206,194,.5)', false)
      c.fillStyle = '#211f1b'; c.beginPath(); c.arc(mx, my, 8, 0, 7); c.fill()
      c.fillStyle = '#25221d'; c.beginPath(); c.moveTo(x + 5, y + 5); c.lineTo(x + 58, y + 5); c.lineTo(x + 30, y + 26); c.lineTo(x + 5, y + 50); c.fill()
      speckle(c, x + 6, y + 6, 40, 34, r, 240, ['#4a463c', '#6a665c', '#55603a', '#3a362e'], 2)
    }) }
  // Two slabs that have sunk toward the kerb (1 m by 0.5 m): the joints stand open, dark and mossy, and each slab
  // shades toward its low edge. The puddle lies on these.
  { const [x, y, w, h] = laid.sunk
    for (const k of [0, 1]) {
      const part: Rect = [x + k * w / 2, y, w / 2, h]
      slab(c, part, r, k ? '#5f5e59' : '#5b5a55')
      const shade = c.createLinearGradient(0, y, 0, y + h); shade.addColorStop(0, 'rgba(0,0,0,.3)'); shade.addColorStop(.6, 'rgba(0,0,0,0)')
      c.fillStyle = shade; c.fillRect(part[0] + 5, y + 5, w / 2 - 10, h - 10)
      cracks(c, part, r, 2, 'rgba(18,17,15,.7)')
    }
    c.fillStyle = '#1d1b17'; c.fillRect(x + w / 2 - 6, y, 12, h); c.fillRect(x, y, w, 9)
    speckle(c, x + w / 2 - 6, y, 12, h, r, 300, ['#3f5230', '#4c6238', '#2c2a24'], 2); speckle(c, x, y, w, 9, r, 500, ['#3f5230', '#4c6238', '#2c2a24'], 2) }
  // Cold tar rolled into a hole (0.9 m by 0.6 m), the cheapest repair there is.
  clipped(c, laid.tar, () => {
    macadam(c, laid.tar, r, '#2b2b2c')
    for (let i = 0; i < 16; i++) blot(c, 0, 0, laid.tar[0] + r() * 300, laid.tar[1] + r() * 200, 20 + r() * 40, r() < .5 ? 'rgba(0,0,0,.2)' : 'rgba(120,116,108,.1)', false)
  })
  wear(c, laid.tar, r, 0, 150, undefined, 12)
  // The cement footing of a kerb railing post or a lamp (0.6 m by 0.4 m), slopped wider than it needed to be.
  cement(c, laid.footing, r, '#716e66', 6); cracks(c, laid.footing, r, 3, 'rgba(22,20,18,.6)'); wear(c, laid.footing, r, 0, 150, undefined, 11)
  // A shop's own threshold (2.6 m by 0.5 m): a cement ramp up to the floor, broom-finished across its width, worn
  // dark and smooth where the door is, its outer edge chipped.
  cement(c, laid.apron, r, '#6e6b62', 0)
  { const [x, y, w, h] = laid.apron
    for (let i = 0; i < 100; i++) { c.fillStyle = r() < .5 ? 'rgba(0,0,0,.04)' : 'rgba(255,255,255,.03)'; c.fillRect(x, y + r() * h, w, 1 + r() * 1.5) }
    for (let i = 0; i < 60; i++) blot(c, 0, 0, x + w * (.3 + r() * .4), y + h * r(), 40 + r() * 70, 'rgba(26,24,20,.1)', false)
    for (let i = 0; i < 90; i++) blot(c, 0, 0, x + w * r(), y + h * r(), 16 + r() * 50, 'rgba(22,20,16,.1)', false)
    const lip = c.createLinearGradient(0, y, 0, y + 14); lip.addColorStop(0, 'rgba(0,0,0,.2)'); lip.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = lip; c.fillRect(x, y, w, 14)
    cracks(c, laid.apron, r, 7, 'rgba(22,20,18,.6)'); rim(c, laid.apron, r, 3, .7); wear(c, laid.apron, r, 0, 220, undefined, 6) }
}

// --- Skins of the things that lie on the pavement ---
export const skin = {
  phone: [0, 0, 600, 400] as Rect, valve: [600, 0, 200, 200] as Rect, gas: [800, 0, 224, 224] as Rect, channel: [0, 404, 600, 120] as Rect,
  news: [600, 228, 424, 300] as Rect, slips: [[0, 528, 100, 110], [100, 528, 100, 110], [200, 528, 100, 110]] as Rect[], packet: [300, 528, 130, 110] as Rect, tissue: [430, 528, 170, 110] as Rect,
  woodMarked: [0, 642, 600, 60] as Rect, wood: [0, 706, 600, 60] as Rect, can: [600, 532, 240, 120] as Rect, canEnd: [840, 532, 120, 120] as Rect,
  foam: [600, 656, 120, 120] as Rect, peel: [720, 656, 120, 120] as Rect, card: [840, 656, 184, 120] as Rect,
  end: [0, 770, 160, 50] as Rect, plain: [168, 774, 52, 52] as Rect, bill: [230, 770, 370, 254] as Rect, cap: [600, 780, 96, 96] as Rect, iron: [700, 780, 120, 120] as Rect,
}
const IRON = '#4a453e', IRON_HI = '#6f685d', IRON_LO = '#221f1c'
// Raised chequer studs on a cast cover.
function studs(c: C, [x, y, w, h]: Rect, pitch: number) {
  for (let gx = x; gx < x + w; gx += pitch) for (let gy = y; gy < y + h; gy += pitch) {
    const ox = gx + (Math.round((gy - y) / pitch) % 2) * pitch / 2
    if (ox + pitch * .6 > x + w) continue
    c.fillStyle = IRON_LO; c.fillRect(ox - 1, gy - 1, pitch * .62, pitch * .62); c.fillStyle = IRON_HI; c.fillRect(ox, gy, pitch * .5, pitch * .5)
  }
}
function dirtOnIron(c: C, [x, y, w, h]: Rect, r: R, n: number) {
  for (let i = 0; i < n; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 5 + r() * 18, r() < .55 ? 'rgba(104,58,28,.3)' : 'rgba(18,16,14,.35)', false)
  speckle(c, x, y, w, h, r, w * h / 30, ['rgba(0,0,0,.2)', 'rgba(150,120,90,.14)'], 2)
}
// Columns of small print, set top to bottom as Chinese newspapers were.
function columns(c: C, r: R, x: number, y: number, w: number, h: number, pitch = 5) {
  for (let cx = x; cx < x + w; cx += pitch) for (let cy = y; cy < y + h; cy += 4) if (r() < .86) { c.fillStyle = ink('32,30,28', .5 + r() * .3); c.fillRect(cx, cy, pitch - 2, 2.6) }
}
// Tear the edge of a sheet so that no side is straight.
function tear(c: C, rect: Rect, r: R, n: number) { wear(c, rect, r, 0, n, undefined, 5) }

function skins(c: C) {
  const r = random(52)
  c.clearRect(0, 0, 1024, 1024)
  // A telephone duct cover (0.9 m by 0.6 m): a steel frame holding two trays filled with concrete, each with two
  // lifting keyholes and a cast badge. The lettering follows the Hong Kong Telephone Company's covers in general;
  // the exact wording is invented.
  { const [x, y, w, h] = skin.phone
    c.fillStyle = IRON_LO; c.fillRect(x, y, w, h)
    c.fillStyle = '#5a4634'; c.fillRect(x + 3, y + 3, w - 6, h - 6); speckle(c, x + 3, y + 3, w - 6, h - 6, r, 2600, ['rgba(120,70,34,.5)', 'rgba(30,26,22,.5)', 'rgba(150,140,124,.3)'], 3)
    for (const k of [0, 1]) {
      const tray: Rect = [x + 16 + k * (w / 2 - 6), y + 16, w / 2 - 26, h - 32]
      c.fillStyle = IRON_LO; c.fillRect(tray[0] - 3, tray[1] - 3, tray[2] + 6, tray[3] + 6)
      c.fillStyle = '#6e5a44'; c.fillRect(tray[0], tray[1], tray[2], tray[3])
      const fill: Rect = [tray[0] + 8, tray[1] + 8, tray[2] - 16, tray[3] - 16]
      cement(c, fill, r, k ? '#7f7b70' : '#878377', 0); cracks(c, fill, r, 3, 'rgba(22,20,18,.6)')
      for (let i = 0; i < 26; i++) { const s = Math.floor(r() * 4), a = r(); blot(c, 0, 0, s < 2 ? fill[0] + a * fill[2] : s === 2 ? fill[0] : fill[0] + fill[2], s < 2 ? (s ? fill[1] + fill[3] : fill[1]) : fill[1] + a * fill[3], 10 + r() * 22, 'rgba(110,60,28,.3)', false) }
      for (const ky of [.2, .8]) { const kx = fill[0] + fill[2] / 2, kyy = fill[1] + fill[3] * ky; c.fillStyle = IRON; c.fillRect(kx - 26, kyy - 12, 52, 24); c.fillStyle = IRON_HI; c.fillRect(kx - 24, kyy - 10, 48, 2); c.fillStyle = '#0c0b0a'; c.fillRect(kx - 15, kyy - 4, 30, 8) }
      c.fillStyle = IRON; c.fillRect(fill[0] + fill[2] / 2 - 56, fill[1] + fill[3] / 2 - 22, 112, 44); c.strokeStyle = IRON_HI; c.lineWidth = 2; c.strokeRect(fill[0] + fill[2] / 2 - 54, fill[1] + fill[3] / 2 - 20, 108, 40)
      c.fillStyle = '#8a8276'; c.font = '700 26px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('H K T C', fill[0] + fill[2] / 2, fill[1] + fill[3] / 2 + 2)
    }
    dirtOnIron(c, skin.phone, r, 60) }
  // A water valve box (0.2 m) and a gas cover (0.26 m), both cast iron. Lettering of the usual kind; invented here.
  { const [x, y, w, h] = skin.valve
    c.fillStyle = IRON_LO; c.fillRect(x, y, w, h); c.fillStyle = IRON; c.fillRect(x + 8, y + 8, w - 16, h - 16)
    studs(c, [x + 22, y + 22, w - 44, h - 44], 20)
    c.fillStyle = IRON; c.fillRect(x + 58, y + 62, 84, 76); c.strokeStyle = IRON_HI; c.lineWidth = 3; c.strokeRect(x + 12, y + 12, w - 24, h - 24)
    c.fillStyle = '#8a8276'; c.font = '700 64px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('W', x + w / 2, y + h / 2 + 4)
    c.fillStyle = '#0c0b0a'; c.fillRect(x + w / 2 - 12, y + 16, 24, 9)
    dirtOnIron(c, skin.valve, r, 22) }
  { const [x, y, w, h] = skin.gas, cx = x + w / 2, cy = y + h / 2
    c.fillStyle = '#7a766b'; c.fillRect(x, y, w, h); speckle(c, x, y, w, h, r, 1500, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.08)'], 2)
    c.fillStyle = IRON_LO; c.beginPath(); c.arc(cx, cy, 108, 0, 7); c.fill(); c.fillStyle = IRON; c.beginPath(); c.arc(cx, cy, 100, 0, 7); c.fill()
    c.save(); c.beginPath(); c.arc(cx, cy, 84, 0, 7); c.clip(); studs(c, skin.gas, 18); c.restore()
    for (const rad of [92, 84]) { c.strokeStyle = IRON_HI; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, rad, 0, 7); c.stroke() }
    c.fillStyle = IRON; c.fillRect(cx - 62, cy - 24, 124, 48); c.fillStyle = '#8a8276'; c.font = '700 30px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('GAS', cx - 26, cy + 2); c.font = '700 26px ' + FONT; c.fillText('煤氣', cx + 30, cy + 2)
    dirtOnIron(c, skin.gas, r, 26) }
  // A drain channel from a downpipe to the kerb (two 0.5 m lengths, 0.2 m wide): cast covers with slots across.
  { const [x, y, w, h] = skin.channel
    c.fillStyle = '#767267'; c.fillRect(x, y, w, h); speckle(c, x, y, w, h, r, 1800, ['rgba(0,0,0,.18)', 'rgba(255,255,255,.08)'], 2)
    for (const k of [0, 1]) {
      const px = x + k * w / 2 + 3
      c.fillStyle = IRON_LO; c.fillRect(px, y + 12, w / 2 - 6, h - 24); c.fillStyle = IRON; c.fillRect(px + 3, y + 15, w / 2 - 12, h - 30)
      c.fillStyle = IRON_HI; c.fillRect(px + 3, y + 15, w / 2 - 12, 2)
      for (let i = 0; i < 11; i++) { const sx = px + 20 + i * 24; c.fillStyle = '#0b0a09'; c.fillRect(sx, y + 30, 11, h - 60); c.fillStyle = IRON_HI; c.fillRect(sx - 2, y + 30, 2, h - 60); if (r() < .4) { c.fillStyle = pick(r, ['#4a4030', '#55603a', '#b9b3a2']); c.fillRect(sx + 1, y + 34 + r() * (h - 80), 9, 5 + r() * 12) } }
    }
    dirtOnIron(c, skin.channel, r, 46) }
  // Half a page of newspaper (0.42 m by 0.3 m). Masthead and matter are invented.
  { const [x, y, w, h] = skin.news
    c.fillStyle = '#c4bda6'; c.fillRect(x, y, w, h)
    c.fillStyle = '#7e221a'; c.fillRect(x + w - 74, y + 14, 56, 150); c.fillStyle = '#e4dcc4'; c.font = '700 32px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'東城日報'].forEach((ch, i) => c.fillText(ch, x + w - 46, y + 36 + i * 35))
    c.fillStyle = '#28261f'; c.font = '700 30px ' + FONT; [...'街市米價再升'].forEach((ch, i) => c.fillText(ch, x + w - 102, y + 30 + i * 31))
    c.fillStyle = '#5e5a50'; c.fillRect(x + 150, y + 16, 130, 96); for (let i = 0; i < 40; i++) blot(c, 0, 0, x + 150 + r() * 130, y + 16 + r() * 96, 6 + r() * 18, r() < .5 ? 'rgba(20,20,18,.3)' : 'rgba(190,186,170,.2)', false)
    columns(c, r, x + 150, y + 122, 130, 164); columns(c, r, x + 16, y + 16, 124, 270); columns(c, r, x + w - 124, y + 220, 110, 66)
    for (const lx of [146, 288]) { c.fillStyle = 'rgba(40,38,34,.6)'; c.fillRect(x + lx, y + 14, 1, h - 28) }
    // Folded, trodden and rained on.
    c.fillStyle = 'rgba(60,54,40,.16)'; c.fillRect(x + w / 2 - 2, y, 4, h)
    for (let i = 0; i < 26; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 16 + r() * 50, 'rgba(70,60,40,.14)', false)
    c.fillStyle = 'rgba(30,28,24,.18)'; c.beginPath(); c.ellipse(x + 110, y + 170, 30, 66, .4, 0, 7); c.fill()
    tear(c, skin.news, r, 120) }
  // Small paper (about 0.1 m): a bus ticket, a shop receipt, a betting slip. All wording invented.
  { const [a, b, d] = skin.slips
    c.fillStyle = '#b9c7a8'; c.fillRect(...a); c.fillStyle = '#34402e'; c.font = '700 20px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0372', a[0] + 50, a[1] + 24); c.font = '700 22px ' + FONT; c.fillText('車票', a[0] + 50, a[1] + 56); c.fillText('壹圓', a[0] + 50, a[1] + 86)
    c.fillStyle = '#cfcab8'; c.fillRect(...b); for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(60,50,110,.6)'; c.fillRect(b[0] + 12, b[1] + 14 + i * 10, 30 + r() * 30, 2.4); c.fillRect(b[0] + 72, b[1] + 14 + i * 10, 16, 2.4) }
    c.fillStyle = '#d2c2c0'; c.fillRect(...d); c.strokeStyle = 'rgba(150,40,40,.7)'; c.lineWidth = 1; for (let gx = 0; gx < 7; gx++) for (let gy = 0; gy < 6; gy++) { c.strokeRect(d[0] + 10 + gx * 12, d[1] + 28 + gy * 12, 8, 8); if (r() < .18) { c.fillStyle = '#1d1c2a'; c.fillRect(d[0] + 11 + gx * 12, d[1] + 29 + gy * 12, 6, 6) } }
    c.fillStyle = 'rgba(150,40,40,.8)'; c.fillRect(d[0] + 10, d[1] + 10, 80, 9)
    for (const s of skin.slips) { for (let i = 0; i < 6; i++) blot(c, 0, 0, s[0] + r() * 100, s[1] + r() * 110, 10 + r() * 24, 'rgba(60,52,38,.18)', false); tear(c, s, r, 26) } }
  // A cigarette packet trodden flat (invented brand: Golden Bridge), and the tissue that oranges are wrapped in.
  { const [x, y, w, h] = skin.packet
    c.fillStyle = '#8f1f1c'; c.fillRect(x, y, w, h); c.fillStyle = '#c9a24a'; c.fillRect(x, y + 14, w, 5); c.fillRect(x, y + h - 19, w, 5)
    c.font = '700 34px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('金橋', x + w / 2, y + h / 2 - 8); c.font = '700 11px Arial, sans-serif'; c.fillText('GOLDEN BRIDGE', x + w / 2, y + h / 2 + 22)
    for (let i = 0; i < 9; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 26, 'rgba(30,24,18,.25)', false)
    for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(220,200,190,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r() * w, y); c.lineTo(x + r() * w, y + h); c.stroke() } }
  { const [x, y, w, h] = skin.tissue
    c.fillStyle = '#b79cc0'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 40; i++) { c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.2)' : 'rgba(70,40,90,.2)'; c.lineWidth = 1; c.beginPath(); const sx = x + r() * w, sy = y + r() * h; c.moveTo(sx, sy); c.lineTo(sx + (r() - .5) * 90, sy + (r() - .5) * 90); c.stroke() }
    c.fillStyle = 'rgba(120,40,60,.7)'; c.beginPath(); c.arc(x + w / 2, y + h / 2, 22, 0, 7); c.fill(); c.fillStyle = '#d9c9a0'; c.font = '700 24px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('橙', x + w / 2, y + h / 2 + 1)
    tear(c, skin.tissue, r, 40) }
  // Box wood: thin sawn pine, grey with handling. One strip carries the packer's stencil (invented: Golden
  // Phoenix oranges).
  for (const rect of [skin.woodMarked, skin.wood]) {
    const [x, y, w, h] = rect
    c.fillStyle = '#b39a70'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 70; i++) { c.strokeStyle = ink(pick(r, ['120,96,60', '150,128,90', '96,78,50']), .2 + r() * .3); c.lineWidth = .6 + r() * 1.4; const gy = y + r() * h; c.beginPath(); c.moveTo(x, gy); c.bezierCurveTo(x + w * .3, gy + (r() - .5) * 8, x + w * .6, gy + (r() - .5) * 8, x + w, gy + (r() - .5) * 6); c.stroke() }
    for (let i = 0; i < 3; i++) { const kx = x + 40 + r() * (w - 80), ky = y + 12 + r() * (h - 24); c.fillStyle = '#6a4c2a'; c.beginPath(); c.ellipse(kx, ky, 7, 4, 0, 0, 7); c.fill(); c.strokeStyle = 'rgba(80,58,34,.5)'; c.beginPath(); c.ellipse(kx, ky, 12, 7, 0, 0, 7); c.stroke() }
    for (let i = 0; i < 30; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 30, 'rgba(60,54,44,.16)', false)
    if (rect === skin.woodMarked) { c.fillStyle = 'rgba(126,34,26,.78)'; c.font = '700 38px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('金鳳橙', x + 150, y + h / 2 + 2); c.font = '700 26px "Courier New", monospace'; c.fillText('ORANGES  40', x + 420, y + h / 2 + 2) }
  }
  // A drinks can (invented label: the word for fizzy drink), its end, white foam, orange skin, carton board.
  { const [x, y, w, h] = skin.can
    c.fillStyle = '#a3261e'; c.fillRect(x, y, w, h); c.fillStyle = '#b9b7ae'; c.fillRect(x, y, w, 10); c.fillRect(x, y + h - 10, w, 10)
    c.fillStyle = '#e2ddd0'; c.fillRect(x, y + 34, w, 4); c.fillRect(x, y + h - 38, w, 4); c.font = '700 40px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('汽水', x + w / 4, y + h / 2 + 2); c.fillText('汽水', x + w * 3 / 4, y + h / 2 + 2)
    for (let i = 0; i < 10; i++) { c.strokeStyle = 'rgba(40,10,8,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r() * w, y + 10); c.lineTo(x + r() * w, y + h - 10); c.stroke() }
    speckle(c, x, y, w, h, r, 300, ['rgba(40,34,28,.4)'], 3) }
  { const [x, y, w, h] = skin.canEnd, cx = x + w / 2, cy = y + h / 2
    c.fillStyle = '#b9b7ae'; c.fillRect(x, y, w, h); c.strokeStyle = '#8a887f'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 48, 0, 7); c.stroke()
    c.fillStyle = '#17161a'; c.beginPath(); c.ellipse(cx, cy + 14, 10, 20, 0, 0, 7); c.fill(); speckle(c, x, y, w, h, r, 200, ['rgba(40,34,28,.3)'], 3) }
  { const [x, y, w, h] = skin.foam
    c.fillStyle = '#d8d6cc'; c.fillRect(x, y, w, h); speckle(c, x, y, w, h, r, 900, ['rgba(255,255,255,.4)', 'rgba(120,116,104,.25)'], 3)
    for (let i = 0; i < 6; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 26, r() < .5 ? 'rgba(150,84,26,.3)' : 'rgba(60,54,44,.2)', false) }
  { const [x, y, w, h] = skin.peel
    c.fillStyle = '#c9731c'; c.fillRect(x, y, w, h); speckle(c, x, y, w, h, r, 1400, ['rgba(120,60,10,.4)', 'rgba(240,160,60,.35)'], 2)
    for (let i = 0; i < 5; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 22, 'rgba(70,50,20,.3)', false) }
  { const [x, y, w, h] = skin.card
    c.fillStyle = '#8f7650'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 46; i++) { c.fillStyle = i % 2 ? 'rgba(50,38,22,.14)' : 'rgba(210,190,150,.1)'; c.fillRect(x + i * 4, y, 2, h) }
    for (let i = 0; i < 12; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 14 + r() * 34, 'rgba(40,32,22,.2)', false)
    c.fillStyle = 'rgba(30,28,26,.6)'; c.font = '700 22px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('24 x 340g', x + w / 2, y + h / 2) }
  // A cigarette end: cork tip, white paper, the burnt end. Along the drawing's length.
  { const [x, y, w, h] = skin.end
    c.fillStyle = '#d6d0be'; c.fillRect(x, y, w, h); c.fillStyle = '#b08442'; c.fillRect(x, y, w * .42, h); speckle(c, x, y, w * .42, h, r, 160, ['rgba(230,200,140,.5)', 'rgba(110,76,30,.5)'], 2)
    c.fillStyle = '#9a8c60'; c.fillRect(x + w * .42, y, 3, h); c.fillStyle = '#3a3632'; c.fillRect(x + w - 16, y, 16, h); c.fillStyle = '#8a8880'; c.fillRect(x + w - 6, y, 6, h)
    for (let i = 0; i < 5; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 8 + r() * 14, 'rgba(60,54,44,.25)', false) }
  { const [x, y, w, h] = skin.plain; c.fillStyle = '#dcdad2'; c.fillRect(x - 6, y - 6, w + 12, h + 12); speckle(c, x - 6, y - 6, w + 12, h + 12, r, 120, ['rgba(0,0,0,.08)'], 2) }
  // A handbill of the kind pasted on every wall and hoarding (0.37 m by 0.25 m): drain clearing, with a telephone
  // number. Invented: the number.
  { const [x, y, w, h] = skin.bill
    c.fillStyle = '#d0cab8'; c.fillRect(x, y, w, h); c.strokeStyle = '#a3261e'; c.lineWidth = 5; c.strokeRect(x + 12, y + 12, w - 24, h - 24)
    c.fillStyle = '#a3261e'; c.font = '700 104px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('通渠', x + w / 2, y + 96)
    c.fillStyle = '#1f1e1c'; c.font = '700 30px ' + FONT; c.fillText('免棚 清理坑渠', x + w / 2, y + 170); c.font = '700 38px Arial, sans-serif'; c.fillText('3-824 617', x + w / 2, y + 214)
    for (let i = 0; i < 18; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 16 + r() * 44, 'rgba(60,52,38,.18)', false)
    tear(c, skin.bill, r, 150) }
  // A crown cap from above, and plain cast iron for frames.
  { const [x, y, w, h] = skin.cap, cx = x + w / 2, cy = y + h / 2
    c.fillStyle = '#8f8c84'; c.fillRect(x, y, w, h); c.fillStyle = '#dedcd4'; c.beginPath(); c.arc(cx, cy, 34, 0, 7); c.fill()
    for (let k = 0; k < 21; k++) { const a = k / 21 * 6.283; c.strokeStyle = 'rgba(40,38,34,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36); c.lineTo(cx + Math.cos(a) * 47, cy + Math.sin(a) * 47); c.stroke() }
    blot(c, 0, 0, cx + 8, cy + 6, 22, 'rgba(110,60,28,.3)', false) }
  { const [x, y, w, h] = skin.iron; c.fillStyle = '#c9c6c0'; c.fillRect(x - 4, y - 4, w + 8, h + 8); speckle(c, x - 4, y - 4, w + 8, h + 8, r, 900, ['rgba(0,0,0,.18)', 'rgba(140,80,40,.22)', 'rgba(255,255,255,.1)'], 3) }
}

export function solidPaints() {
  const named = <M extends { name: string, userData: Record<string, unknown> }>(m: M, name: string, order: number) => { m.name = 'pavement-' + name; m.userData.order = order; return m }
  return {
    laid: named(painted(1024, 1024, laidPieces, { clear: true, rough: .95, bump: .004 }), 'laid', 1),
    skin: named(painted(1024, 1024, skins, { cut: true, both: true, rough: .8, bump: .003, lettered: true }), 'things', 0),
  }
}
