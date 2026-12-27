import * as T from 'three'
import { FONT, blot, painted, random, runs, speckle, type Rect } from './lot-9-kit'

// Paintwork of the white van. The body is drawn flat, side by side: each panel of the van takes its texture straight
// from its own place in the drawing, so door gaps, rust and road dirt sit exactly where the metal is.
// The firm's name on the sides and both number plates are invented.
type C = CanvasRenderingContext2D
export const SIZE = 1024
export const LONG = 4.42, HALF = LONG / 2, LOW = .3, HIGH = 1.9
export const part = {
  left: [0, 0, 1024, 360] as Rect, right: [0, 360, 1024, 360] as Rect, front: [0, 720, 300, 304] as Rect, rear: [300, 720, 300, 304] as Rect,
  roof: [600, 720, 200, 304] as Rect, plateFront: [800, 720, 224, 56] as Rect, plateRear: [800, 780, 224, 56] as Rect, plain: [804, 844, 40, 176] as Rect,
  lamp: [860, 844, 80, 60] as Rect, grille: [860, 910, 160, 50] as Rect,
}
// Where a point of the van falls in the drawing, in pixels. Sides read as seen from outside.
export const sidePx = (x: number, y: number, left: boolean): [number, number] => [(left ? (x + HALF) / LONG : 1 - (x + HALF) / LONG) * 1024, (left ? 0 : 360) + (HIGH - y) / (HIGH - LOW) * 360]
export const frontPx = (z: number, y: number): [number, number] => [(z + .85) / 1.7 * 300, 720 + (HIGH - y) / (HIGH - LOW) * 304]
export const rearPx = (z: number, y: number): [number, number] => [300 + (.85 - z) / 1.7 * 300, 720 + (HIGH - y) / (HIGH - LOW) * 304]
export const roofPx = (x: number, z: number): [number, number] => [600 + (z + .85) / 1.7 * 200, 720 + (x + HALF) / LONG * 304]
export const plainPx = (y: number): [number, number] => [824, 844 + (HIGH - y) / (HIGH - LOW) * 176]

const WHITE = '#e4e2d8'
// A pressed line in sheet metal: a dark gap with a highlight on its lower lip.
function seam(c: C, points: [number, number][], wide = 2) {
  for (const [dy, ink, w] of [[0, 'rgba(24,24,22,.85)', wide], [wide, 'rgba(255,255,255,.5)', 1]] as const) {
    c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath()
    points.forEach(([x, y], i) => i ? c.lineTo(x + dy * .6, y + dy * .6) : c.moveTo(x + dy * .6, y + dy * .6)); c.stroke()
  }
}
function rustAt(c: C, r: () => number, x: number, y: number, spread: number, n: number) {
  for (let i = 0; i < n; i++) {
    const px = x + (r() - .5) * spread, py = y + (r() - .5) * spread * .5
    blot(c, 0, 0, px, py, 1.5 + r() * r() * 9, r() < .5 ? 'rgba(98,50,24,.75)' : 'rgba(70,38,22,.7)', false)
    const run = c.createLinearGradient(0, py, 0, py + 16 + r() * 30); run.addColorStop(0, 'rgba(128,66,28,.55)'); run.addColorStop(1, 'rgba(128,66,28,0)')
    c.fillStyle = run; c.fillRect(px - 1, py, 2 + r() * 2, 46)
  }
}

function side(c: C, left: boolean, axles: number[]) {
  const r = random(left ? 5 : 9), [x0, y0] = left ? [0, 0] : [0, 360], P = (x: number, y: number) => sidePx(x, y, left)
  c.save(); c.beginPath(); c.rect(x0, y0, 1024, 360); c.clip()
  c.fillStyle = WHITE; c.fillRect(x0, y0, 1024, 360)
  const shade = c.createLinearGradient(0, y0, 0, y0 + 360); shade.addColorStop(0, 'rgba(255,255,255,.2)'); shade.addColorStop(.5, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(60,54,44,.16)')
  c.fillStyle = shade; c.fillRect(x0, y0, 1024, 360)
  // Two pressed creases the length of the body, and the gaps of the doors.
  for (const y of [.8, 1.0]) seam(c, [P(-HALF, y), P(HALF, y)], 1)
  seam(c, [P(-1.0, 1.84), P(-1.0, .78), P(-1.02, .7), P(-1.12, .4)])
  seam(c, [P(-2.08, 1.04), P(-2.08, .42)])
  if (left) seam(c, [P(-.94, 1.84), P(-.94, .4), P(.3, .4), P(.3, 1.84)])
  else { seam(c, [P(.3, 1.84), P(.3, .4)], 1); const [fx, fy] = P(1.62, .98); seam(c, [[fx - 16, fy - 14], [fx + 16, fy - 14], [fx + 16, fy + 14], [fx - 16, fy + 14], [fx - 16, fy - 14]], 1) }
  // The rear quarter is a blind panel with a shallow pressing where a window could go.
  { const [ax, ay] = P(.5, 1.74), [bx, by] = P(1.95, 1.12); c.strokeStyle = 'rgba(40,40,36,.35)'; c.lineWidth = 2; c.strokeRect(Math.min(ax, bx), ay, Math.abs(bx - ax), by - ay); c.strokeStyle = 'rgba(255,255,255,.5)'; c.strokeRect(Math.min(ax, bx) + 2, ay + 2, Math.abs(bx - ax), by - ay) }
  // The firm's name on the blind panel and the door (invented): Shun Lee Transport.
  { const [mx, my] = P(1.22, 1.46)
    c.fillStyle = '#1f4f8a'; c.font = '700 62px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText('\u{9806}\u{5229}\u{904b}\u{8f38}', mx, my - 14)
    c.fillStyle = '#9a241c'; c.font = '700 26px Arial, sans-serif'; c.fillText('3-820417', mx, my + 38)
    const [dx, dy] = P(-1.56, .88); c.fillStyle = '#1f4f8a'; c.font = '700 15px Arial, sans-serif'; c.fillText('SHUN LEE TRANSPORT CO.', dx, dy) }
  // Scuffs and chips, then rust: round the arches, along the sill, at the foot of each door gap.
  speckle(c, x0, y0, 1024, 360, r, 900, ['rgba(60,56,48,.10)', 'rgba(255,255,255,.14)'], 3)
  for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(70,66,58,.25)'; c.lineWidth = 1; const sx = x0 + r() * 1024, sy = y0 + 150 + r() * 190; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 10 + r() * 50, sy + (r() - .5) * 6); c.stroke() }
  for (const ax of axles) {
    c.strokeStyle = 'rgba(96,50,24,.55)'; c.lineWidth = 5; c.beginPath()
    for (let a = -.05; a < Math.PI + .06; a += .1) { const [px, py] = P(ax + Math.cos(a) * .405, .33 + Math.sin(a) * .405); c.lineTo(px, py) }
    c.stroke()
    for (let i = 0; i < 5; i++) { const a = r() * r() * 1.2 + (r() < .5 ? 0 : Math.PI - 1.2), [px, py] = P(ax + Math.cos(a) * .43, .33 + Math.sin(a) * .43); rustAt(c, r, px, py, 14, 4) }
  }
  for (let i = 0; i < 14; i++) { const [px, py] = P(-HALF + r() * LONG, .32 + r() * .04); rustAt(c, r, px, py, 10, 2) }
  for (const x of left ? [-1.0, -.94, .3] : [-1.0, .3]) { const [px, py] = P(x, .44); rustAt(c, r, px, py, 12, 5) }
  { const [px, py] = P(2.1, .5); rustAt(c, r, px, py, 30, 9) }
  { const [px, py] = P(-2.0, 1.02); rustAt(c, r, px, py, 14, 3) }
  // Road dirt: a film rising from the sill, and a plume thrown back from each wheel.
  const [, top] = P(0, .95), [, foot] = P(0, LOW)
  const film = c.createLinearGradient(0, top, 0, foot); film.addColorStop(0, 'rgba(92,80,60,0)'); film.addColorStop(.6, 'rgba(92,80,60,.22)'); film.addColorStop(1, 'rgba(70,60,46,.62)')
  c.fillStyle = film; c.fillRect(x0, top, 1024, foot - top)
  for (const ax of axles) for (let i = 0; i < 70; i++) { const back = r() * r() * .9, up = r() * (.5 - back * .3); const [px, py] = P(ax + .42 + back, .34 + up); blot(c, 0, 0, px, py, 5 + r() * 16, 'rgba(80,68,50,.16)', false) }
  runs(c, x0, P(0, 1.04)[1], 1024, 90, r, 46, '70,64,52', .2)
  runs(c, x0, P(0, 1.84)[1], 1024, 60, r, 30, '70,64,52', .22)
  c.restore()
}

function ends(c: C) {
  const r = random(21)
  for (const [rect, px] of [[part.front, frontPx], [part.rear, rearPx]] as const) {
    const [x, y, w, h] = rect, front = rect === part.front
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    c.fillStyle = WHITE; c.fillRect(x, y, w, h)
    if (front) {
      // The dark band that carries the lamps, with the maker's name between them.
      const [ax, ay] = px(-.8, .97), [bx, by] = px(.8, .8)
      c.fillStyle = '#2a2b2a'; c.fillRect(ax, ay, bx - ax, by - ay)
      for (let i = 1; i < 5; i++) { c.fillStyle = 'rgba(160,164,160,.5)'; c.fillRect(ax + 62, ay + i * (by - ay) / 5, bx - ax - 124, 1) }
      c.fillStyle = '#c9ccc6'; c.font = '700 15px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('T O Y O T A', (ax + bx) / 2, (ay + by) / 2 + 1)
      seam(c, [px(-.74, 1.04), px(.74, 1.04)], 1)
      // Insects and grit on the nose, chips along the lower edge.
      for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(60,50,36,' + (.2 + r() * .4) + ')'; c.fillRect(x + r() * w, y + h * (.2 + r() * .6), 1 + r() * 2, 1 + r() * 2) }
      for (let i = 0; i < 9; i++) { const [qx, qy] = px(-.8 + r() * 1.6, .44 + r() * .06); rustAt(c, r, qx, qy, 8, 2) }
    } else {
      // Tailgate gap, the handle recess, badges, and the heavy dirt a flat tail collects.
      seam(c, [px(-.7, 1.82), px(-.76, 1.04), px(-.76, .5), px(.76, .5), px(.76, 1.04), px(.7, 1.82), px(-.7, 1.82)])
      const [hx, hy] = px(0, .72); c.fillStyle = 'rgba(40,40,38,.5)'; c.fillRect(hx - 22, hy - 5, 44, 10)
      c.fillStyle = '#3a3b3a'; c.font = '700 10px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText('TOYOTA', px(.52, .62)[0], px(0, .62)[1]); c.fillText('HIACE', px(-.52, .62)[0], px(0, .62)[1])
      const dirt = c.createLinearGradient(0, y, 0, y + h); dirt.addColorStop(.1, 'rgba(90,78,60,.1)'); dirt.addColorStop(.6, 'rgba(90,78,60,.38)'); dirt.addColorStop(1, 'rgba(70,60,46,.7)')
      c.fillStyle = dirt; c.fillRect(x, y, w, h)
      for (let i = 0; i < 60; i++) blot(c, 0, 0, x + r() * w, y + h * (.45 + r() * .55), 6 + r() * 20, 'rgba(84,72,54,.14)', false)
      for (let i = 0; i < 12; i++) { const [qx, qy] = px(-.76 + r() * 1.52, .5 + r() * .04); rustAt(c, r, qx, qy, 8, 2) }
      // Fingers have wiped the dirt by the handle.
      c.fillStyle = 'rgba(228,226,216,.35)'; for (let i = 0; i < 4; i++) c.fillRect(hx - 40 + i * 7, hy - 24, 4, 18)
    }
    speckle(c, x, y, w, h, r, 300, ['rgba(60,56,48,.12)'], 3)
    runs(c, x, px(0, front ? 1.04 : 1.1)[1], w, 70, r, 24, '70,64,52', .22)
    c.restore()
  }
  // Roof: ribs pressed along its length, chalky paint, rust creeping in from the gutters.
  { const [x, y, w, h] = part.roof
    c.fillStyle = '#dcdad0'; c.fillRect(x, y, w, h)
    for (let i = 1; i < 8; i++) { c.fillStyle = 'rgba(60,58,52,.3)'; c.fillRect(x + i * w / 8, y + 22, 2, h - 44); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + i * w / 8 + 2, y + 22, 1, h - 44) }
    for (let i = 0; i < 40; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 8 + r() * 26, 'rgba(96,90,76,.12)', false)
    for (let i = 0; i < 40; i++) blot(c, 0, 0, x + (r() < .5 ? r() * 12 : w - r() * 12), y + r() * h, 2 + r() * 6, 'rgba(120,60,26,.6)', false) }
  // A strip of plain paint for pillars and corners, dirty toward the foot.
  { const [x, y, w, h] = part.plain
    c.fillStyle = WHITE; c.fillRect(x - 4, y - 4, w + 8, h + 8)
    const dirt = c.createLinearGradient(0, y + h * .5, 0, y + h); dirt.addColorStop(0, 'rgba(92,80,60,0)'); dirt.addColorStop(1, 'rgba(70,60,46,.6)')
    c.fillStyle = dirt; c.fillRect(x - 4, y, w + 8, h + 4); speckle(c, x - 4, y, w + 8, h, r, 60, ['rgba(110,56,24,.5)', 'rgba(60,56,48,.15)'], 3) }
  // Hong Kong plates of the time: black on white in front, black on yellow behind. The number is invented.
  for (const [rect, ground] of [[part.plateFront, '#e9e7dc'], [part.plateRear, '#e0b722']] as const) {
    const [x, y, w, h] = rect
    c.fillStyle = ground; c.fillRect(x, y, w, h); c.strokeStyle = '#151515'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, w - 4, h - 4)
    c.fillStyle = '#151515'; c.font = '700 44px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DT 3861', x + w / 2, y + h / 2 + 3, w - 22)
    speckle(c, x, y, w, h, r, 120, ['rgba(70,60,46,.25)'], 3)
    const dirt = c.createLinearGradient(0, y, 0, y + h); dirt.addColorStop(.4, 'rgba(70,60,46,0)'); dirt.addColorStop(1, 'rgba(70,60,46,.4)'); c.fillStyle = dirt; c.fillRect(x, y, w, h)
  }
  // A fluted headlamp glass, and the cross-hatched face of a side lamp.
  { const [x, y, w, h] = part.lamp
    const g = c.createRadialGradient(x + w / 2, y + h / 2, 4, x + w / 2, y + h / 2, w * .6); g.addColorStop(0, '#f4f6f2'); g.addColorStop(.5, '#b9c2c2'); g.addColorStop(1, '#6f7a7c')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    for (let i = 0; i < w; i += 5) { c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + i, y, 1, h); c.fillStyle = 'rgba(40,50,52,.2)'; c.fillRect(x + i + 2, y, 1, h) } }
  { const [x, y, w, h] = part.grille
    c.fillStyle = '#e8e8e4'; c.fillRect(x, y, w, h)
    for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x + i, y, 1, h) }
    for (let i = 0; i < h; i += 4) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, y + i, w, 1) } }
}

// Glass as the street sees it: sky in the upper half, the dark of the cab below, dust everywhere but the wiped arcs.
export const pane = { screen: [0, 0, 512, 256] as Rect, side: [0, 256, 256, 256] as Rect, rear: [256, 256, 256, 256] as Rect }
function glass(c: C) {
  const r = random(3)
  c.clearRect(0, 0, 512, 512)
  for (const [x, y, w, h] of [pane.screen, pane.side, pane.rear]) {
    const sky = c.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, 'rgba(150,170,178,.78)'); sky.addColorStop(.45, 'rgba(70,86,90,.6)'); sky.addColorStop(1, 'rgba(28,36,36,.55)')
    c.fillStyle = sky; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(196,186,160,' + (.05 + r() * .1) + ')'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 3) }
    const dust = c.createLinearGradient(0, y, 0, y + h); dust.addColorStop(.5, 'rgba(170,158,130,.05)'); dust.addColorStop(1, 'rgba(170,158,130,.4)')
    c.fillStyle = dust; c.fillRect(x, y, w, h)
    c.restore()
  }
  // The two arcs the wipers keep clean.
  c.save(); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); c.globalCompositeOperation = 'destination-out'
  for (const cx of [150, 372]) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(cx, 262); c.arc(cx, 262, 196, Math.PI * 1.13, Math.PI * 1.87); c.closePath(); c.fill() }
  c.restore()
  c.strokeStyle = 'rgba(190,180,150,.35)'; c.lineWidth = 3; for (const cx of [150, 372]) { c.beginPath(); c.arc(cx, 262, 196, Math.PI * 1.13, Math.PI * 1.87); c.stroke() }
}

// Rubber, vinyl, undercoat and bare steel share one grained ground and take their colour from each part.
function grain(c: C, w: number, h: number) {
  const r = random(40)
  c.fillStyle = '#d6d6d2'; c.fillRect(0, 0, w, h)
  speckle(c, 0, 0, w, h, r, 2600, ['rgba(0,0,0,.10)', 'rgba(255,255,255,.10)', 'rgba(90,70,40,.08)'], 3)
  for (let i = 0; i < 12; i++) blot(c, w, h, r() * w, r() * h, 10 + r() * 30, 'rgba(96,80,56,.14)')
}

export function vanPaints(axles: number[]) {
  const named = <M extends T.Material>(m: M, name: string) => { m.name = 'van-' + name; return m }
  const body = painted(SIZE, SIZE, c => { c.fillStyle = WHITE; c.fillRect(0, 0, SIZE, SIZE); side(c, true, axles); side(c, false, axles); ends(c) }, { lettered: true, rough: .42, metal: .25 })
  const glazing = painted(512, 512, glass, { rough: .08, metal: .6, both: true })
  glazing.transparent = true
  // Paint and glass mirror a small painted street: sky over the road, tenements along both sides of it.
  const street = painted(256, 128, (c, w, h) => {
    const r = random(31), sky = c.createLinearGradient(0, 0, 0, h / 2)
    sky.addColorStop(0, '#8fa3b4'); sky.addColorStop(1, '#d5dcdf'); c.fillStyle = sky; c.fillRect(0, 0, w, h / 2)
    c.fillStyle = '#5d5b56'; c.fillRect(0, h / 2, w, h / 2)
    // Across the picture is the compass; the lots stand to the north and south (a quarter and three quarters).
    for (let x = 0; x < w; x += 3) {
      const toSide = Math.abs(Math.sin(x / w * Math.PI * 2)), tall = 4 + toSide ** 2 * (26 + r() * 14)
      c.fillStyle = ['#6f6a60', '#7a756a', '#5f5b53'][Math.floor(r() * 3)]; c.fillRect(x, h / 2 - tall, 3, tall + 2)
    }
  }).map!
  street.mapping = T.EquirectangularReflectionMapping
  for (const [m, strength] of [[body, .32], [glazing, 1]] as const) { m.envMap = street; m.envMapIntensity = strength }
  return {
    body: named(body, 'body'), glass: named(glazing, 'glass'),
    trim: named(painted(128, 128, grain, { tile: .5, rough: .8 }), 'trim'),
    archLip: named(Object.assign(painted(128, 128, grain, { tile: .5, rough: .9 }), { side: T.DoubleSide }), 'arch'),
    lining: named(Object.assign(painted(128, 128, grain, { tile: .5, rough: .9 }), { side: T.BackSide }), 'lining'),
    bright: named(painted(128, 128, grain, { tile: .5, rough: .3, metal: .85 }), 'bright'),
    lens: named(painted(64, 64, (c, w, h) => { c.fillStyle = '#f2f2f2'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 4) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) } }, { tile: .06, rough: .18, metal: .1 }), 'lens'),
  }
}
export type VanPaints = ReturnType<typeof vanPaints>
