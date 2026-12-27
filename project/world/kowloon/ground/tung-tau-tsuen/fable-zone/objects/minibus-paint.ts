import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetReflection } from '../../../../../../materials/shop-reflection'
import { FONT, blot, painted, random, runs, speckle, type Rect, type XYZ } from './lot-9-kit'
import { ARCH, AXLES, BELT, GUTTER, HALF, LONG, WHEEL, WIN0, type P2 } from './minibus-kit'

// Paintwork of the minibus. The body is drawn flat, panel by panel, and every panel of the bus takes its texture
// from its own place in the drawing, so seams, rust and road dirt sit where the metal is.
// The livery is the real one of the public light bus: cream with a red roof and a red band at the waist. The
// lettering follows what the law had painted on every such bus; the plate DK 5273, the route and the fare are invented.
type C = CanvasRenderingContext2D
export const SIZE = 1024
const LOW = .34, HIGH = 2.44, CREAM = '#e6dcae', RED = '#ab2a20', BAND: P2 = [1.13, 1.235], RED_FROM = 2.2
const GROTESQUE = '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'
export const part = {
  left: [0, 0, 1024, 340] as Rect, right: [0, 340, 1024, 340] as Rect, front: [0, 680, 330, 344] as Rect, rear: [330, 680, 330, 344] as Rect,
  roof: [660, 680, 200, 344] as Rect, plateFront: [864, 680, 160, 40] as Rect, plateRear: [864, 724, 160, 40] as Rect, board: [864, 768, 160, 100] as Rect,
  fare: [864, 872, 60, 60] as Rect, lamp: [928, 872, 92, 60] as Rect, cream: [868, 940, 30, 80] as Rect, red: [908, 940, 30, 80] as Rect, badge: [944, 940, 76, 36] as Rect,
}
// Where a point of the bus falls in the drawing, in pixels. Sides and ends read as seen from outside.
const down = (y: number, high: number) => (HIGH - y) / (HIGH - LOW) * high
export const sidePx = (left: boolean) => (p: XYZ): P2 => [(left ? (p[0] + HALF) / LONG : 1 - (p[0] + HALF) / LONG) * 1024, (left ? 0 : 340) + down(p[1], 340)]
export const frontPx = (p: XYZ): P2 => [(p[2] + 1.02) / 2.04 * 330, 680 + down(p[1], 344)]
export const rearPx = (p: XYZ): P2 => [330 + (1.02 - p[2]) / 2.04 * 330, 680 + down(p[1], 344)]
export const roofPx = (p: XYZ): P2 => [662 + (p[2] + 1.02) / 2.04 * 196, 682 + (p[0] + HALF) / LONG * 340]
export const creamPx = (p: XYZ): P2 => [883, 944 + (2.44 - p[1]) / 2.1 * 72]
export const redPx = (p: XYZ): P2 => [912 + (p[2] + 1.1) / 2.2 * 22, 944 + (p[0] + 3.2) / 6.4 * 72]

// Grit, tar spots and dead insects: small round marks. Round, because a square mark of three pixels is two
// centimetres of plainly square dirt when the bus is at arm's length.
function flecks(c: C, x: number, y: number, w: number, h: number, r: () => number, count: number, colors: string[], size = 3) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[Math.floor(r() * colors.length)]
    c.beginPath(); c.arc(x + r() * w, y + r() * h, .5 + r() * r() * size * .6, 0, 7); c.fill()
  }
}
// A pressed line in sheet metal: a dark gap with a highlight on its lower lip.
function seam(c: C, points: P2[], wide = 2) {
  for (const [dy, ink, w] of [[0, 'rgba(30,26,20,.8)', wide], [wide, 'rgba(255,252,236,.5)', 1]] as const) {
    c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath()
    points.forEach(([x, y], i) => i ? c.lineTo(x + dy * .6, y + dy * .6) : c.moveTo(x + dy * .6, y + dy * .6)); c.stroke()
  }
}
// Rust breaking through, each spot with the run it leaves below it.
function rustAt(c: C, r: () => number, x: number, y: number, spread: number, n: number) {
  for (let i = 0; i < n; i++) {
    const px = x + (r() - .5) * spread, py = y + (r() - .5) * spread * .5
    blot(c, 0, 0, px, py, 1.5 + r() * r() * 8, r() < .5 ? 'rgba(98,50,24,.75)' : 'rgba(70,38,22,.7)', false)
    const run = c.createLinearGradient(0, py, 0, py + 14 + r() * 26); run.addColorStop(0, 'rgba(128,66,28,.5)'); run.addColorStop(1, 'rgba(128,66,28,0)')
    c.fillStyle = run; c.fillRect(px - 1, py, 2 + r() * 2, 40)
  }
}
// The two colours of the livery over a panel `w` wide whose heights are found by Y, with the sun's fading.
function livery(c: C, r: () => number, x0: number, w: number, Y: (y: number) => number, y0: number, h: number) {
  c.fillStyle = CREAM; c.fillRect(x0, y0, w, h)
  c.fillStyle = RED; c.fillRect(x0, y0, w, Y(RED_FROM) - y0); c.fillRect(x0, Y(BAND[1]), w, Y(BAND[0]) - Y(BAND[1]))
  // The band was brushed on by hand: each edge wanders a few millimetres in long slow waves. Drawn as a smooth
  // red line along the edge, so that close up it is a brush edge and not a row of square steps.
  for (const edge of BAND) {
    const phase = r() * 6
    c.strokeStyle = RED; c.lineWidth = 2.2; c.beginPath()
    for (let x = x0; x <= x0 + w; x += 4) { const y = Y(edge) + Math.sin(x * .021 + phase) * .7 + Math.sin(x * .0057 + phase * 2) * .6; x === x0 ? c.moveTo(x, y) : c.lineTo(x, y) }
    c.stroke()
  }
  const shade = c.createLinearGradient(0, y0, 0, y0 + h); shade.addColorStop(0, 'rgba(255,255,255,.14)'); shade.addColorStop(.5, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(60,50,30,.18)')
  c.fillStyle = shade; c.fillRect(x0, y0, w, h)
  for (let i = 0; i < 40; i++) blot(c, 0, 0, x0 + r() * w, y0 + r() * h, 14 + r() * 40, r() < .5 ? 'rgba(255,250,226,.07)' : 'rgba(90,76,50,.06)', false)
}

function sidePanel(c: C, left: boolean) {
  const r = random(left ? 14 : 21), y0 = left ? 0 : 340, px = sidePx(left), P = (x: number, y: number) => px([x, y, 0]), Y = (y: number) => P(0, y)[1]
  c.save(); c.beginPath(); c.rect(0, y0, 1024, 340); c.clip()
  livery(c, r, 0, 1024, Y, y0, 340)
  // A crease along the skirt, the joints of the panels, and the doors and flaps let into them.
  seam(c, [P(-HALF, .66), P(HALF, .66)], 1)
  for (const x of [.34, 2.0]) seam(c, [P(x, BELT), P(x, .4)], 1)
  if (left) {
    seam(c, [P(-1.52, 2.2), P(-1.52, .4)]); seam(c, [P(-.7, 2.2), P(-.7, .4)])
    // The luggage flap behind the back wheel.
    seam(c, [P(1.86, 1.02), P(2.6, 1.02), P(2.6, .5), P(1.86, .5), P(1.86, 1.02)], 1)
  } else {
    // The driver's door, cut round the wheel arch, and the fuel flap.
    seam(c, [P(-2.6, 1.3), P(-2.6, .98), P(-2.5, .86), P(-1.62, .86), P(-1.6, 2.2)])
    seam(c, [P(-2.6, 1.3), P(-2.72, 1.36)], 1)
    seam(c, [P(.5, .98), P(.84, .98), P(.84, .7), P(.5, .7), P(.5, .98)], 1)
    for (const x of [-.6, -.1]) seam(c, [P(x, .98), P(x + .42, .98), P(x + .42, .5), P(x, .5), P(x, .98)], 1)
  }
  // What the law had painted on the side of every public light bus, in red: the words and the seats.
  { const [mx, my] = P(left ? .62 : -.62 + .7, .94)
    c.fillStyle = RED; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 30px ' + FONT; c.fillText('\u{516c}\u{5171}\u{5c0f}\u{578b}\u{5df4}\u{58eb}', mx, my - 16)
    c.font = '700 13px ' + GROTESQUE; c.fillText('PUBLIC LIGHT BUS', mx, my + 8)
    c.font = '700 15px ' + FONT; c.fillText('\u{5341}\u{56db}\u{5ea7}\u{4f4d}', mx - 34, my + 26); c.font = '700 12px ' + GROTESQUE; c.fillText('14 SEATS', mx + 34, my + 26) }
  // Chips and scuffs at bumper and trolley height, darker where the door is handled and kicked.
  flecks(c, 0, y0, 1024, 340, r, 1100, ['rgba(70,60,40,.10)', 'rgba(255,252,236,.14)'], 3)
  for (let i = 0; i < 34; i++) { c.strokeStyle = r() < .3 ? 'rgba(40,40,40,.3)' : 'rgba(96,86,64,.28)'; c.lineWidth = 1 + r(); const [sx, sy] = P(-HALF + r() * LONG, .5 + r() * .7); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 10 + r() * 70, sy + (r() - .5) * 5); c.stroke() }
  if (left) for (let i = 0; i < 50; i++) { const [sx, sy] = P(-1.5 + r() * .8, .42 + r() * r() * 1.2); blot(c, 0, 0, sx, sy, 3 + r() * 10, 'rgba(60,52,40,.12)', false) }
  // A long dent's shadow where something scraped along the off side.
  if (!left) { const [ax, ay] = P(1.7, .82), [bx] = P(2.6, .82); const g = c.createLinearGradient(0, ay - 8, 0, ay + 8); g.addColorStop(0, 'rgba(40,34,24,0)'); g.addColorStop(.5, 'rgba(40,34,24,.3)'); g.addColorStop(1, 'rgba(255,250,230,.25)'); c.fillStyle = g; c.fillRect(Math.min(ax, bx), ay - 8, Math.abs(bx - ax), 16); rustAt(c, r, (ax + bx) / 2, ay, 60, 7) }
  // Rust: round the arches, along the skirt, at the foot of the door gaps and under the gutter.
  for (const ax of AXLES) {
    c.strokeStyle = 'rgba(96,50,24,.5)'; c.lineWidth = 4; c.beginPath()
    for (let a = -.05; a < Math.PI + .06; a += .1) { const [qx, qy] = P(ax + Math.cos(a) * (ARCH + .006), WHEEL + Math.sin(a) * (ARCH + .006)); c.lineTo(qx, qy) }
    c.stroke()
    for (let i = 0; i < 6; i++) { const a = r() * r() * 1.2 + (r() < .5 ? 0 : Math.PI - 1.2), [qx, qy] = P(ax + Math.cos(a) * (ARCH + .03), WHEEL + Math.sin(a) * (ARCH + .03)); rustAt(c, r, qx, qy, 12, 3) }
  }
  for (let i = 0; i < 18; i++) { const [qx, qy] = P(-HALF + r() * LONG, .42 + r() * .04); rustAt(c, r, qx, qy, 10, 2) }
  for (const x of left ? [-1.52, -.7, 2.0] : [-1.6, .34, 2.0]) { const [qx, qy] = P(x, .46); rustAt(c, r, qx, qy, 10, 4) }
  for (let i = 0; i < 9; i++) { const [qx, qy] = P(-2.4 + r() * 5.2, 2.27); rustAt(c, r, qx, qy, 8, 2) }
  // Road dirt: a film rising from the skirt, a plume thrown back from each wheel, and rain runs off the gutter,
  // off the window ledge and off the moulding at the waist.
  const film = c.createLinearGradient(0, Y(1.05), 0, Y(LOW)); film.addColorStop(0, 'rgba(92,80,60,0)'); film.addColorStop(.55, 'rgba(92,80,60,.2)'); film.addColorStop(1, 'rgba(70,60,46,.66)')
  c.fillStyle = film; c.fillRect(0, Y(1.05), 1024, Y(LOW) - Y(1.05))
  for (const ax of AXLES) for (let i = 0; i < 80; i++) { const back = r() * r() * 1.1, up = r() * (.6 - back * .3), [qx, qy] = P(ax + ARCH + back, .4 + up); blot(c, 0, 0, qx, qy, 5 + r() * 16, 'rgba(80,68,50,.15)', false) }
  runs(c, 0, Y(GUTTER - .02), 1024, 26, r, 60, '50,30,24', .2)
  runs(c, 0, Y(WIN0 - .01), 1024, 44, r, 70, '74,66,50', .26)
  runs(c, 0, Y(BELT - .03), 1024, 80, r, 50, '74,66,50', .2)
  c.restore()
}

function endPanels(c: C) {
  for (const front of [true, false]) {
    const r = random(front ? 31 : 37), x0 = front ? 0 : 330, px = front ? frontPx : rearPx, P = (z: number, y: number) => px([0, y, z]), Y = (y: number) => P(0, y)[1]
    c.save(); c.beginPath(); c.rect(x0, 680, 330, 344); c.clip()
    livery(c, r, x0, 330, Y, 680, 344)
    if (front) {
      // The dark band the lamps sit in, and the row of air slots under the windscreen.
      c.fillStyle = '#1c1c1b'; c.fillRect(x0, Y(1.0), 330, Y(.77) - Y(1.0))
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x0, Y(1.0) + i * 3, 330, 1) }
      for (let z = -.62; z < .6; z += .075) { const [qx, qy] = P(z, 1.335); c.fillStyle = 'rgba(24,22,18,.85)'; c.fillRect(qx, qy, 8, 5); c.fillStyle = 'rgba(255,252,236,.45)'; c.fillRect(qx, qy + 5, 8, 1) }
      // Flies and grit on the nose, and the dust the wipers push to the foot of the glass.
      flecks(c, x0, Y(2.2), 330, Y(.5) - Y(2.2), r, 500, ['rgba(60,50,36,.2)', 'rgba(30,26,20,.18)'], 2)
      runs(c, x0, Y(1.4), 330, 40, r, 40, '74,66,50', .3)
    } else {
      // The engine cover's joints across the back, a dull plate where an advertisement was peeled off, and exhaust
      // soot rising from the off side corner.
      seam(c, [P(-.8, 1.22), P(.8, 1.22)], 1); seam(c, [P(-.8, 1.22), P(-.8, .6), P(.8, .6), P(.8, 1.22)], 1)
      { const [ax, ay] = P(.5, 1.06), [bx, by] = P(-.5, .8); c.fillStyle = 'rgba(255,252,236,.16)'; c.fillRect(ax, ay, bx - ax, by - ay); c.strokeStyle = 'rgba(80,70,50,.3)'; c.lineWidth = 1; c.strokeRect(ax, ay, bx - ax, by - ay) }
      for (let i = 0; i < 60; i++) { const [qx, qy] = P(-.9 + r() * .6, .5 + r() * r() * .9); blot(c, 0, 0, qx, qy, 6 + r() * 20, 'rgba(26,24,22,.12)', false) }
      runs(c, x0, Y(1.44), 330, 60, r, 50, '74,66,50', .32)
    }
    flecks(c, x0, 680, 330, 344, r, 300, ['rgba(70,60,40,.10)', 'rgba(255,252,236,.12)'], 3)
    for (let i = 0; i < 6; i++) { const [qx, qy] = P(-.95 + r() * 1.9, .5 + r() * .12); rustAt(c, r, qx, qy, 10, 3) }
    const film = c.createLinearGradient(0, Y(front ? 1.0 : 1.3), 0, Y(LOW)); film.addColorStop(0, 'rgba(84,72,54,0)'); film.addColorStop(1, 'rgba(70,60,46,' + (front ? .5 : .72) + ')')
    c.fillStyle = film; c.fillRect(x0, Y(1.3), 330, Y(LOW) - Y(1.3))
    c.restore()
  }
  // The roof: red gone chalky in the sun, dust lying in the hollows, runs toward the gutters.
  { const [x, y, w, h] = part.roof, r = random(44)
    c.fillStyle = RED; c.fillRect(x, y, w, h)
    for (let i = 0; i < 60; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 34, r() < .6 ? 'rgba(226,160,140,.12)' : 'rgba(70,56,44,.12)', false)
    speckle(c, x, y, w, h, r, 900, ['rgba(80,66,50,.18)', 'rgba(240,220,200,.10)'], 2)
    for (let i = 0; i < 26; i++) { const qx = x + r() * w, qy = y + r() * h, d = 2 + r() * 5; c.strokeStyle = 'rgba(70,58,46,.22)'; c.lineWidth = 1; c.beginPath(); c.ellipse(qx, qy, d, d * .7, 0, 0, 7); c.stroke() }
    for (let i = 0; i < 5; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 2 + r() * 3, 'rgba(236,236,228,.7)', false)
    // Pressed ribs across the roof, each with dirt lying against it.
    for (let i = 1; i < 12; i++) { const ry = y + i * h / 12; c.fillStyle = 'rgba(60,20,16,.4)'; c.fillRect(x + 14, ry, w - 28, 1); c.fillStyle = 'rgba(255,200,180,.28)'; c.fillRect(x + 14, ry + 1, w - 28, 1); c.fillStyle = 'rgba(70,56,44,.14)'; c.fillRect(x + 14, ry - 3, w - 28, 3) } }
  // Hong Kong plates: black on white at the front, black on yellow at the back.
  for (const [rect, ground] of [[part.plateFront, '#e6e4da'], [part.plateRear, '#d9b521']] as const) {
    const [x, y, w, h] = rect, r = random(w + y)
    c.fillStyle = ground; c.fillRect(x, y, w, h); c.strokeStyle = '#151515'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, h - 4)
    c.fillStyle = '#151515'; c.font = '700 33px ' + GROTESQUE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DK 5273', x + w / 2, y + h / 2 + 2, w - 16)
    speckle(c, x, y, w, h, r, 90, ['rgba(70,60,46,.25)'], 3)
    const dirt = c.createLinearGradient(0, y, 0, y + h); dirt.addColorStop(.4, 'rgba(70,60,46,0)'); dirt.addColorStop(1, 'rgba(70,60,46,.4)'); c.fillStyle = dirt; c.fillRect(x, y, w, h)
  }
  // The route board that stands in the windscreen: red brushed characters on white. Mong Kok, by way of Kowloon
  // City and Prince Edward (an invented working), and the fare on a card beside it.
  { const [x, y, w, h] = part.board
    c.fillStyle = '#ece8da'; c.fillRect(x, y, w, h); c.strokeStyle = '#a3241b'; c.lineWidth = 3; c.strokeRect(x + 3, y + 3, w - 6, h - 6)
    c.fillStyle = '#b0231a'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 62px ' + FONT; c.fillText('\u{65fa}\u{89d2}', x + w / 2, y + 58, w - 14)
    c.font = '700 17px ' + FONT; c.fillText('\u{4e5d}\u{9f8d}\u{57ce} \u{592a}\u{5b50}', x + w / 2, y + 17)
    const sun = c.createLinearGradient(x, 0, x + w, 0); sun.addColorStop(0, 'rgba(255,240,200,.18)'); sun.addColorStop(1, 'rgba(120,100,70,.14)'); c.fillStyle = sun; c.fillRect(x, y, w, h) }
  { const [x, y, w, h] = part.fare
    c.fillStyle = '#e3c73c'; c.fillRect(x, y, w, h); c.fillStyle = '#b0231a'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 30px ' + GROTESQUE; c.fillText('$2', x + w / 2, y + h / 2 - 6); c.font = '700 15px ' + FONT; c.fillText('\u{5143}\u{6b63}', x + w / 2, y + h - 12) }
  // A fluted headlamp glass.
  { const [x, y, w, h] = part.lamp
    const g = c.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, w * .6); g.addColorStop(0, '#f4f6f2'); g.addColorStop(.5, '#b9c2c2'); g.addColorStop(1, '#6f7a7c')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    for (let i = 0; i < w; i += 5) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + i, y, 1, h); c.fillStyle = 'rgba(40,50,52,.2)'; c.fillRect(x + i + 2, y, 1, h) } }
  for (const [rect, ink] of [[part.cream, CREAM], [part.red, RED]] as const) { c.fillStyle = ink; c.fillRect(rect[0] - 4, rect[1] - 4, rect[2] + 8, rect[3] + 8); speckle(c, rect[0] - 4, rect[1] - 4, rect[2] + 8, rect[3] + 8, random(7), 60, ['rgba(70,60,40,.12)'], 2) }
  // The maker's name in bright letters for the dark band.
  { const [x, y, w, h] = part.badge
    c.fillStyle = '#1c1c1b'; c.fillRect(x, y, w, h); c.fillStyle = '#d4d6d2'; c.font = '700 19px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TOYOTA', x + w / 2, y + h / 2 + 1, w - 6) }
}

// Glass as the street sees it: sky in the upper part, the dim of the saloon below, dust everywhere but the wiped arcs.
export const pane = { screen: [0, 0, 512, 256] as Rect, side: [0, 256, 256, 256] as Rect, rear: [256, 256, 256, 256] as Rect }
function glass(c: C) {
  const r = random(3)
  c.clearRect(0, 0, 512, 512)
  for (const [x, y, w, h] of [pane.screen, pane.side, pane.rear]) {
    const sky = c.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, 'rgba(168,186,192,.7)'); sky.addColorStop(.4, 'rgba(84,100,104,.5)'); sky.addColorStop(1, 'rgba(34,42,42,.46)')
    c.fillStyle = sky; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(196,186,160,' + (.05 + r() * .1) + ')'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 3) }
    const dust = c.createLinearGradient(0, y, 0, y + h); dust.addColorStop(.5, 'rgba(170,158,130,.04)'); dust.addColorStop(1, 'rgba(170,158,130,.36)')
    c.fillStyle = dust; c.fillRect(x, y, w, h)
    // Rain marks dried on the side and back glass.
    if (y) runs(c, x, y, w, h * .8, r, 26, '200,192,170', .16)
    c.restore()
  }
  // The two arcs the wipers keep clean.
  c.save(); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); c.globalCompositeOperation = 'destination-out'
  for (const cx of [140, 372]) { c.fillStyle = 'rgba(0,0,0,.34)'; c.beginPath(); c.moveTo(cx, 262); c.arc(cx, 262, 200, Math.PI * 1.12, Math.PI * 1.88); c.closePath(); c.fill() }
  c.restore()
  c.strokeStyle = 'rgba(190,180,150,.35)'; c.lineWidth = 3; for (const cx of [140, 372]) { c.beginPath(); c.arc(cx, 262, 200, Math.PI * 1.12, Math.PI * 1.88); c.stroke() }
}

// Rubber, vinyl, undercoat and bare steel share one grained ground and take their colour from each part.
function grain(c: C, w: number, h: number) {
  const r = random(40)
  c.fillStyle = '#d6d6d2'; c.fillRect(0, 0, w, h)
  speckle(c, 0, 0, w, h, r, 2600, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.10)', 'rgba(90,70,40,.08)'], 3)
  for (let i = 0; i < 12; i++) blot(c, w, h, r() * w, r() * h, 10 + r() * 30, 'rgba(96,80,56,.14)')
}

// The fine finish of old coach enamel, as a grey picture that repeats: mid grey is the plain paint, lighter is
// duller (dust, scratches from years of the wash brush), dark dots are chips. Everything is drawn nine times over
// so that it runs across the edges and the repeat shows no seam.
function fineFinish() {
  const S = 256, r = random(77)
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#989898'; c.fillRect(0, 0, S, S)
    const each = (draw: (dx: number, dy: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) draw(dx, dy) }
    // Orange peel: the faint waviness of brushed enamel.
    for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, rad = 5 + r() * 12, ink = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; each((dx, dy) => { c.fillStyle = ink; c.beginPath(); c.arc(x + dx, y + dy, rad, 0, 7); c.fill() }) }
    // Wash scratches, mostly along the bus, a few across.
    for (let i = 0; i < 150; i++) {
      const x = r() * S, y = r() * S, long = 10 + r() * r() * 110, lean = (r() - .5) * (i % 6 ? .16 : 2.4), ink = 'rgba(255,255,255,' + (.1 + r() * .3) + ')'
      each((dx, dy) => { c.strokeStyle = ink; c.lineWidth = .7; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(lean) * long, y + dy + Math.sin(lean) * long); c.stroke() })
    }
    // Dust that the wash leaves, and chips.
    for (let i = 0; i < 1400; i++) { c.fillStyle = 'rgba(255,255,255,' + (.08 + r() * .22) + ')'; c.fillRect(r() * S, r() * S, 1, 1) }
    for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, rad = .6 + r() * r() * 1.8; each((dx, dy) => { c.fillStyle = 'rgba(20,20,20,.8)'; c.beginPath(); c.arc(x + dx, y + dy, rad, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + dx - rad, y + dy + rad, rad * 2, .7) }) }
  })
  map.colorSpace = T.NoColorSpace
  map.repeat.set(24, 24)
  return map
}

export function busPaints() {
  const named = <M extends T.Material>(m: M, name: string) => { m.name = 'minibus-' + name; return m }
  const sky = streetReflection()
  const body = painted(SIZE, SIZE, c => { c.fillStyle = CREAM; c.fillRect(0, 0, SIZE, SIZE); sidePanel(c, true); sidePanel(c, false); endPanels(c) }, { lettered: true, rough: .44, metal: .12 })
  body.envMap = sky; body.envMapIntensity = .45
  // The drawing gives 165 px to the metre, which is soft at arm's length. What is too fine for it (wash scratches,
  // dust, the pits of stone chips) is in a small second picture laid 24 times across the drawing, about a
  // millimetre to the pixel, and it changes only how the paint shines and catches the light, not its colour.
  const fine = fineFinish()
  body.roughnessMap = fine; body.bumpMap = fine; body.bumpScale = .5; body.roughness = .74
  const glazing = painted(512, 512, glass, { rough: .06, metal: .5, both: true })
  glazing.transparent = true; glazing.depthWrite = false; glazing.envMap = sky; glazing.envMapIntensity = 1.1
  const bright = painted(128, 128, (c, w, h) => { c.fillStyle = '#dcdcda'; c.fillRect(0, 0, w, h); speckle(c, 0, 0, w, h, random(41), 500, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.07)'], 2); for (let i = 0; i < 5; i++) blot(c, w, h, i * 29 % w, i * 53 % h, 26, 'rgba(96,80,56,.1)') }, { tile: .5, rough: .34, metal: .6 })
  bright.envMap = sky; bright.envMapIntensity = .9
  return {
    body: named(body, 'body'), glass: named(glazing, 'glass'), bright: named(bright, 'bright'),
    trim: named(painted(128, 128, grain, { tile: .5, rough: .82 }), 'trim'),
    both: named(painted(128, 128, grain, { tile: .5, rough: .9, both: true }), 'liner'),
    lining: named(Object.assign(painted(128, 128, grain, { tile: .5, rough: .9 }), { side: T.BackSide }), 'lining'),
    lens: named(painted(64, 64, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) } }, { tile: .06, rough: .18, metal: .1 }), 'lens'),
  }
}
export type BusPaints = ReturnType<typeof busPaints>
