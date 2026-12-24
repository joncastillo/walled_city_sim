import * as T from 'three'
import { blot, painted, random, speckle, type Rect } from './lot-9-kit'

// Painted layers for the carriageway: paint markings and stains (see-through), trench reinstatements, and cast iron.
// Rectangles are in pixels of each drawing.
type C = CanvasRenderingContext2D
type R = () => number

// Bite pieces out of what is drawn, so paint and patches end in a broken edge and show the road through their wear.
export function wear(c: C, [x, y, w, h]: Rect, r: R, specks: number, edge: number, band?: [number, number], grit = 9) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < specks; i++) {
    // Wear gathers in a band where wheels run, if one is given (as shares of the height).
    const v = band && r() < .75 ? band[0] + r() * (band[1] - band[0]) : r()
    c.fillStyle = 'rgba(0,0,0,' + (.5 + r() * .5) + ')'; c.fillRect(x + r() * w, y + v * h, 1 + r() * r() * grit, 1 + r() * grit / 3)
  }
  for (let i = 0; i < edge; i++) {
    const along = r(), side = Math.floor(r() * 4), px = side < 2 ? x + along * w : side === 2 ? x : x + w, py = side < 2 ? (side ? y + h : y) : y + along * h
    blot(c, 0, 0, px, py, (2 + r() * 7) * Math.min(1, grit / 9 + .2), 'rgba(0,0,0,.9)', false)
  }
  c.restore()
}
// Paint worn off as it really goes: flakes with broken outlines, gathered in patches where wheels run and thin
// elsewhere, a pepper of pin holes where single stones show through, and bites out of the edges. `long` stretches the
// flakes along the way traffic runs (the x of the drawing).
export function chipped(c: C, [x, y, w, h]: Rect, r: R, flakes: number, band?: [number, number], size = 9, long = 1.8) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'destination-out'
  const flake = (px: number, py: number, rad: number) => {
    const n = 5 + Math.floor(r() * 4), turn = r() * 6.3, stretch = 1 + r() * (long - 1)
    c.fillStyle = 'rgba(0,0,0,' + (.55 + r() * .45) + ')'; c.beginPath()
    for (let k = 0; k < n; k++) { const a = turn + k / n * 6.283, q = rad * (.45 + r() * .75); c.lineTo(px + Math.cos(a) * q * stretch, py + Math.sin(a) * q) }
    c.closePath(); c.fill()
  }
  // Worn patches: each a crowd of flakes round one place, larger toward its heart.
  const patches = Math.max(1, Math.round(flakes / 45))
  for (let i = 0; i < patches; i++) {
    const v = band ? band[0] + r() * (band[1] - band[0]) : r(), cx = x + r() * w, cy = y + v * h, sx = 14 + r() * 50, sy = 4 + r() * Math.min(16, h * .16)
    for (let k = 0; k < 30; k++) { const dx = (r() + r() + r() - 1.5) * sx, dy = (r() + r() + r() - 1.5) * sy; flake(cx + dx, cy + dy, (.7 + r() * r() * size * .5) * (1.25 - Math.min(1, Math.abs(dx) / sx))) }
  }
  for (let i = 0; i < flakes * .35; i++) flake(x + r() * w, y + r() * h, .5 + r() * r() * size * .3)
  for (let i = 0; i < flakes * 2; i++) { c.fillStyle = 'rgba(0,0,0,' + (.4 + r() * .5) + ')'; c.beginPath(); c.arc(x + r() * w, y + r() * h, .35 + r() * .7, 0, 7); c.fill() }
  // The edges break up first: bites all the way round, deeper on the long sides.
  for (let i = 0; i < (w + h) / 5; i++) {
    const along = r(), side = Math.floor(r() * 4)
    flake(side < 2 ? x + along * w : side === 2 ? x : x + w, side < 2 ? (side ? y + h : y) : y + along * h, 1 + r() * r() * size * .45)
  }
  c.restore()
}
export function cracks(c: C, [x, y, w, h]: Rect, r: R, n: number, ink: string, erase = false) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  if (erase) c.globalCompositeOperation = 'destination-out'
  c.strokeStyle = ink; c.lineJoin = 'round'
  // A crack runs roughly straight, kinks a little at each stone, and only seldom throws off a thinner branch.
  const run = (px: number, py: number, a: number, steps: number, wide: number) => {
    c.lineWidth = wide; c.beginPath(); c.moveTo(px, py)
    for (let k = 0; k < steps; k++) {
      a += (r() - .5) * .5; px += Math.cos(a) * (4 + r() * 9); py += Math.sin(a) * (4 + r() * 9); c.lineTo(px, py)
      if (wide > .9 && r() < .05) { c.stroke(); run(px, py, a + (r() < .5 ? 1 : -1) * (.5 + r() * .7), steps * .4, wide * .6); c.lineWidth = wide; c.beginPath(); c.moveTo(px, py) }
    }
    c.stroke()
  }
  for (let i = 0; i < n; i++) run(x + r() * w, y + r() * h, r() * 6.3, 16 + r() * 26, .8 + r() * .9)
  c.restore()
}
// Bitumen macadam: a ground colour crowded with stones.
export function macadam(c: C, [x, y, w, h]: Rect, r: R, ground: string) {
  c.fillStyle = ground; c.fillRect(x, y, w, h)
  speckle(c, x, y, w, h, r, w * h / 9, ['rgba(255,255,255,.09)', 'rgba(0,0,0,.2)', 'rgba(170,160,140,.1)', 'rgba(0,0,0,.12)'], 2)
}

export const mark = {
  barWorn: [0, 0, 640, 136] as Rect, barSound: [0, 140, 640, 136] as Rect, yellow: [0, 282, 640, 26] as Rect, yellowB: [0, 312, 640, 26] as Rect, white: [0, 342, 640, 26] as Rect,
  oil: [0, 1, 2].map(i => [i * 256, 380, 256, 256] as Rect), crazed: [768, 380, 256, 256] as Rect, longCracks: [644, 0, 380, 372] as Rect,
  channel: [0, 640, 1024, 126] as Rect, track: [0, 770, 1024, 124] as Rect, wet: [0, 898, 384, 126] as Rect, scuff: [384, 898, 640, 126] as Rect,
}
function marks(c: C) {
  const r = random(1987)
  c.clearRect(0, 0, 1024, 1024)
  // Thermoplastic paint: laid thick, yellowed, greyed by tyres, worn through where wheels cross it.
  const paint = (rect: Rect, ground: string, specks: number, band?: [number, number], grit = 9) => {
    const [x, y, w, h] = rect
    c.fillStyle = ground; c.fillRect(x, y, w, h)
    speckle(c, x, y, w, h, r, w * h / 26, ['rgba(60,56,50,.14)', 'rgba(255,255,255,.12)', 'rgba(40,38,34,.1)'], 3)
    // Tyre dirt drawn along the paint in soft lengths, never a ruled stripe from end to end.
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 26; i++) {
      const x0 = x + r() * w * .9 - w * .1, x1 = x0 + w * (.12 + r() * .4), g = c.createLinearGradient(x0, 0, x1, 0), a = .04 + r() * .1
      g.addColorStop(0, 'rgba(34,31,28,0)'); g.addColorStop(.3 + r() * .4, 'rgba(34,31,28,' + a + ')'); g.addColorStop(1, 'rgba(34,31,28,0)')
      c.fillStyle = g; c.fillRect(x0, y + r() * h, x1 - x0, 1 + r() * Math.min(7, h * .2))
    }
    for (let i = 0; i < w * h / 2600; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 6 + r() * 22, r() < .6 ? 'rgba(52,46,38,.1)' : 'rgba(250,246,230,.07)', false)
    c.restore()
    cracks(c, rect, r, 2 + h / 45, 'rgba(0,0,0,1)', true)
    chipped(c, rect, r, specks, band, grit)
  }
  paint(mark.barWorn, '#c9c6b8', 1500, [.15, .85]); paint(mark.barSound, '#d3d0c3', 420)
  paint(mark.yellow, '#b9942a', 260, undefined, 3.5); paint(mark.yellowB, '#ad8c2c', 620, [.3, 1], 3.5); paint(mark.white, '#cdcabd', 480, undefined, 3.5)
  // Oil dropped by standing engines: a black heart, a brown halo, a trail of single drops.
  mark.oil.forEach(([x, y, w, h], k) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 5 + k * 2; i++) {
      const cx = x + w * (.3 + r() * .4), cy = y + h * (.3 + r() * .4), rad = 14 + r() * 34
      blot(c, 0, 0, cx, cy, rad * 2.1, 'rgba(46,38,28,.28)', false)
      for (let j = 0; j < 9; j++) blot(c, 0, 0, cx + (r() - .5) * rad, cy + (r() - .5) * rad, rad * (.3 + r() * .5), 'rgba(14,13,12,.62)', false)
    }
    for (let i = 0; i < 40; i++) blot(c, 0, 0, x + w * (.12 + r() * .76), y + h * (.12 + r() * .76), 2 + r() * 5, 'rgba(16,14,12,.7)', false)
    c.restore()
  })
  cracks(c, mark.longCracks, r, 6, 'rgba(18,17,16,.62)')
  // Crazing: the surface broken into blocks the size of a hand, the net fading out toward its edge.
  { const [x, y, w, h] = mark.crazed, n = 19, at: [number, number][][] = []
    for (let i = 0; i <= n; i++) { at.push([]); for (let j = 0; j <= n; j++) at[i].push([x + (i + (r() - .5) * 1.1) * w / n, y + (j + (r() - .5) * 1.1) * h / n]) }
    const edge = (a: [number, number], b: [number, number]) => {
      const far = Math.hypot((a[0] + b[0]) / 2 - x - w / 2, (a[1] + b[1]) / 2 - y - h / 2) / (w / 2)
      if (far > .5 + r() * .45 || r() < .12) return
      // Each crack is a ragged line of several kinks, with the stain of the fines that water pumps out of it lying
      // to both sides: a wide faint band under a narrow black one whose width changes along its length.
      const kinks: [number, number][] = [a]
      for (let k = 1; k < 4; k++) kinks.push([a[0] + (b[0] - a[0]) * k / 4 + (r() - .5) * 4.5, a[1] + (b[1] - a[1]) * k / 4 + (r() - .5) * 4.5])
      kinks.push(b)
      const line = (wide: number, ink: string) => { c.strokeStyle = ink; c.lineWidth = wide; c.beginPath(); kinks.forEach((q, k) => k ? c.lineTo(...q) : c.moveTo(...q)); c.stroke() }
      line(5 + r() * 4, 'rgba(34,30,24,' + (.13 - far * .08) + ')')
      line(2.2 + r() * 1.5, 'rgba(120,112,98,' + (.1 - far * .05) + ')')
      for (let k = 0; k < 4; k++) { c.strokeStyle = 'rgba(12,11,10,' + (.75 - far * .45) + ')'; c.lineWidth = .4 + r() * r() * 1.9; c.beginPath(); c.moveTo(...kinks[k]); c.lineTo(...kinks[k + 1]); c.stroke() }
    }
    // The worst of it has sunk a little and holds damp; a few blocks near the heart have lost their surface.
    blot(c, 0, 0, x + w / 2, y + h / 2, w * .42, 'rgba(26,24,20,.2)', false)
    for (let k = 0; k < 5; k++) {
      const i = 6 + Math.floor(r() * 7), j = 6 + Math.floor(r() * 7), quad = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]]
      c.fillStyle = 'rgba(20,19,17,' + (.3 + r() * .3) + ')'; c.beginPath(); quad.forEach((q, n) => n ? c.lineTo(q[0] + (r() - .5) * 3, q[1] + (r() - .5) * 3) : c.moveTo(...q)); c.closePath(); c.fill()
      for (let n = 0; n < 14; n++) { c.fillStyle = 'rgba(150,144,130,.5)'; c.fillRect(quad[0][0] + r() * w / 19, quad[0][1] + r() * h / 19, 1 + r(), 1 + r()) }
    }
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { if (i < n) edge(at[i][j], at[i + 1][j]); if (j < n && r() < .8) edge(at[i][j], at[i][j + 1]) } }
  for (const rect of [mark.longCracks]) { const [x, y, w, h] = rect; c.save(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 60; i++) { const s = Math.floor(r() * 4), a = r(); blot(c, 0, 0, s < 2 ? x + a * w : s === 2 ? x : x + w, s < 2 ? (s ? y + h : y) : y + a * h, 26, 'rgba(0,0,0,1)', false) } c.restore() }
  // The channel by the kerb: silt, damp, leaves, cigarette ends and scraps of paper. It repeats end to end.
  { const [x, y, w, h] = mark.channel
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    const silt = c.createLinearGradient(0, y, 0, y + h); silt.addColorStop(0, 'rgba(40,36,30,0)'); silt.addColorStop(.55, 'rgba(40,36,30,.3)'); silt.addColorStop(1, 'rgba(28,26,22,.72)')
    c.fillStyle = silt; c.fillRect(x, y, w, h)
    for (let i = 0; i < 90; i++) { const bx = x + r() * w, by = y + h * (.45 + r() * .55), rad = 8 + r() * 26; for (const dx of [-w, 0, w]) blot(c, 0, 0, bx + dx, by, rad, r() < .5 ? 'rgba(24,22,18,.3)' : 'rgba(86,74,54,.22)', false) }
    for (let i = 0; i < 46; i++) {
      const kind = r(), bx = x + 8 + r() * (w - 16), by = y + h * (.72 + r() * .26)
      c.save(); c.translate(bx, by); c.rotate(r() * 6.3)
      if (kind < .6) { c.fillStyle = ['#4f4526', '#5a4526', '#3f3b24', '#5f4c2a'][Math.floor(r() * 4)]; c.beginPath(); c.ellipse(0, 0, 2 + r() * 2.5, 1 + r() * 1.2, 0, 0, 7); c.fill() }
      else if (kind < .88) { c.fillStyle = '#8d8876'; c.fillRect(-2, -.7, 4, 1.4); c.fillStyle = '#7a5c30'; c.fillRect(.6, -.7, 1.4, 1.4) }
      else { c.fillStyle = ['#77736a', '#6a4c44', '#636a70'][Math.floor(r() * 3)]; c.fillRect(-3, -2, 3 + r() * 4, 2 + r() * 3) }
      c.restore()
    }
    c.restore() }
  // Where wheels run: stone polished pale, with dark rubber laid along it. It repeats end to end.
  { const [x, y, w, h] = mark.track
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    const polish = c.createLinearGradient(0, y, 0, y + h); polish.addColorStop(0, 'rgba(160,156,146,0)'); polish.addColorStop(.5, 'rgba(160,156,146,.12)'); polish.addColorStop(1, 'rgba(160,156,146,0)')
    c.fillStyle = polish; c.fillRect(x, y, w, h)
    for (let i = 0; i < 400; i++) { c.fillStyle = 'rgba(14,13,12,.05)'; c.fillRect(x + r() * w, y + h * (.3 + r() * .4), 6 + r() * 40, 1 + r() * 2) }
    c.restore() }
  // Damp spreading from a gully, and the black scuffs of tyres braking at the crossing.
  { const [x, y, w, h] = mark.wet; for (let i = 0; i < 30; i++) blot(c, 0, 0, x + w * (.25 + r() * .5), y + h * (.3 + r() * .4), 20 + r() * 34, 'rgba(22,22,20,.2)', false) }
  { const [x, y, w, h] = mark.scuff
    for (let i = 0; i < 16; i++) { const by = y + h * (.15 + r() * .7), x0 = x + w * (.1 + r() * .3), x1 = x0 + w * (.2 + r() * .35), g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(12,12,12,0)'); g.addColorStop(.3, 'rgba(12,12,12,' + (.12 + r() * .22) + ')'); g.addColorStop(1, 'rgba(12,12,12,0)'); c.fillStyle = g; c.fillRect(x0, by, x1 - x0, 5 + r() * 9) } }
}

export const laid = { dark: [0, 0, 1024, 200] as Rect, grey: [0, 204, 1024, 200] as Rect, square: [0, 408, 400, 400] as Rect, cross: [404, 408, 620, 200] as Rect, pale: [404, 612, 620, 200] as Rect,
  seam: [0, 816, 1024, 36] as Rect, paper: [0, 860, 200, 160] as Rect, can: [204, 860, 120, 160] as Rect, board: [328, 860, 220, 160] as Rect }
function patches(c: C) {
  const r = random(64)
  c.clearRect(0, 0, 1024, 1024)
  const lay = (rect: Rect, ground: string, tar: number) => {
    const [x, y, w, h] = rect
    macadam(c, rect, r, ground)
    for (let i = 0; i < 20; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 30 + r() * 60, r() < .5 ? 'rgba(0,0,0,.1)' : 'rgba(150,146,136,.07)', false)
    // The saw cut round the trench was sealed with poured tar, which wanders and has cracked away in places.
    c.strokeStyle = 'rgba(12,12,13,.92)'; c.lineWidth = tar; c.lineJoin = 'round'; c.beginPath()
    const inset = tar * .8
    for (let i = 0; i <= 40; i++) c.lineTo(x + inset + (w - 2 * inset) * i / 40, y + inset + (r() - .5) * 3)
    for (let i = 0; i <= 12; i++) c.lineTo(x + w - inset + (r() - .5) * 3, y + inset + (h - 2 * inset) * i / 12)
    for (let i = 40; i >= 0; i--) c.lineTo(x + inset + (w - 2 * inset) * i / 40, y + h - inset + (r() - .5) * 3)
    c.closePath(); c.stroke()
    cracks(c, rect, r, 4, 'rgba(10,10,10,.6)')
    // The edge of the fill is broken, not scalloped: a few soft losses and many small bites.
    wear(c, rect, r, 0, 22); chipped(c, rect, r, 0, undefined, 7, 2.4)
  }
  // The joint between two widths of paving, sealed with tar that has since opened: a ragged dark line.
  { const [x, y, w, h] = laid.seam
    for (let pass = 0; pass < 3; pass++) { c.strokeStyle = 'rgba(14,14,15,' + (.85 - pass * .25) + ')'; c.lineWidth = 2 + pass * 3; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(x + w * i / 60, y + h / 2 + Math.sin(i * 1.7) * 2 + (r() - .5) * 3); c.stroke() }
    wear(c, laid.seam, r, 500, 0, undefined, 6) }
  // Rubbish the traffic has flattened: a sheet of newspaper, a drink can, a piece of carton.
  { const [x, y, w, h] = laid.paper
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(.08); c.fillStyle = '#b3ae9c'; c.fillRect(-w * .42, -h * .4, w * .84, h * .8)
    for (let col = 0; col < 4; col++) for (let row = 0; row < 22; row++) { c.fillStyle = 'rgba(40,38,34,.5)'; c.fillRect(-w * .38 + col * w * .2, -h * .28 + row * 5, w * .16 * (.6 + r() * .4), 2) }
    c.fillStyle = 'rgba(30,28,26,.8)'; c.fillRect(-w * .38, -h * .36, w * .5, 9); c.restore()
    for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(20,19,18,.22)'; c.fillRect(x, y + h * (.2 + i * .13), w, 9) }
    wear(c, laid.paper, r, 300, 70) }
  { const [x, y, w, h] = laid.can
    c.fillStyle = '#8f2a22'; c.beginPath(); c.ellipse(x + w / 2, y + h / 2, w * .3, h * .4, 0, 0, 7); c.fill()
    c.fillStyle = '#b9b7ae'; c.beginPath(); c.ellipse(x + w / 2, y + h * .16, w * .26, h * .07, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + w / 2, y + h * .84, w * .26, h * .07, 0, 0, 7); c.fill()
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(30,10,8,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w * .22, y + h * (.25 + i * .09)); c.lineTo(x + w * .78, y + h * (.22 + i * .1 + r() * .04)); c.stroke() }
    speckle(c, x + w * .2, y + h * .1, w * .6, h * .8, r, 200, ['rgba(40,34,28,.4)'], 3) }
  { const [x, y, w, h] = laid.board
    c.fillStyle = '#8a7350'; c.beginPath(); c.moveTo(x + 14, y + 20); c.lineTo(x + w - 20, y + 10); c.lineTo(x + w - 8, y + h - 26); c.lineTo(x + 30, y + h - 10); c.closePath(); c.fill()
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(50,38,22,.16)'; c.fillRect(x + 14, y + 14 + i * 3.4, w - 30, 1) }
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(20,19,18,.3)'; c.fillRect(x, y + 30 + i * 30, w, 12) }
    wear(c, laid.board, r, 260, 60) }
  lay(laid.dark, '#2f3033', 7); lay(laid.grey, '#55544f', 5); lay(laid.square, '#38393b', 7); lay(laid.cross, '#44443f', 6); lay(laid.pale, '#66645c', 4)
}

export const cast = { cover: [0, 0, 512, 512] as Rect, collar: [512, 0, 256, 256] as Rect, pit: [512, 256, 256, 256] as Rect, plain: [776, 8, 240, 240] as Rect }
function iron(c: C) {
  const r = random(12)
  c.fillStyle = '#3b3631'; c.fillRect(0, 0, 1024, 512)
  // The cover: a studded field inside two rings, key holes, and the initials of the Public Works Department.
  { const mid = 256
    c.fillStyle = '#34302c'; c.beginPath(); c.arc(mid, mid, 252, 0, 7); c.fill()
    c.save(); c.beginPath(); c.arc(mid, mid, 214, 0, 7); c.clip()
    for (let gx = 0; gx < 512; gx += 30) for (let gy = 0; gy < 512; gy += 30) {
      const ox = gx + (Math.floor(gy / 30) % 2) * 15
      c.fillStyle = '#211e1b'; c.fillRect(ox - 1, gy - 1, 20, 20); c.fillStyle = '#6b635a'; c.fillRect(ox, gy, 16, 16); c.fillStyle = '#857c70'; c.fillRect(ox + 2, gy + 2, 10, 9)
    }
    c.restore()
    for (const [rad, wide] of [[232, 16], [212, 5]] as const) { c.strokeStyle = '#6b635a'; c.lineWidth = wide; c.beginPath(); c.arc(mid, mid, rad, 0, 7); c.stroke(); c.strokeStyle = '#1d1b19'; c.lineWidth = 2; c.beginPath(); c.arc(mid, mid, rad - wide / 2 - 1, 0, 7); c.stroke() }
    c.fillStyle = '#34302c'; c.fillRect(mid - 92, mid - 34, 184, 68); c.strokeStyle = '#6b635a'; c.lineWidth = 4; c.strokeRect(mid - 92, mid - 34, 184, 68)
    c.fillStyle = '#8a8176'; c.font = '700 50px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P W D', mid, mid + 3)
    for (const s of [-1, 1]) { c.fillStyle = '#0e0d0c'; c.beginPath(); c.ellipse(mid + s * 150, mid, 9, 20, 0, 0, 7); c.fill() }
    // Traffic has polished the crown; rust and dirt lie in the hollows and round the rim.
    blot(c, 0, 0, mid, mid, 240, 'rgba(170,160,146,.2)', false)
    for (let i = 0; i < 90; i++) blot(c, 0, 0, mid + (r() - .5) * 500, mid + (r() - .5) * 500, 6 + r() * 18, r() < .6 ? 'rgba(98,56,28,.3)' : 'rgba(20,18,16,.35)', false)
    speckle(c, 0, 0, 512, 512, r, 5000, ['rgba(0,0,0,.2)', 'rgba(150,120,90,.14)'], 2) }
  // Concrete collar the frame is bedded in, cracked at one corner; and the silted dark under a grating.
  { const rect = cast.collar, [x, y, w, h] = rect
    macadam(c, rect, r, '#77746a'); cracks(c, rect, r, 5, 'rgba(26,24,22,.7)')
    for (let i = 0; i < 20; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 30, 'rgba(30,28,24,.22)', false)
    c.strokeStyle = 'rgba(14,14,14,.8)'; c.lineWidth = 5; c.strokeRect(x + 3, y + 3, w - 6, h - 6) }
  { const [x, y, w, h] = cast.pit
    c.fillStyle = '#0b0b0a'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 30; i++) blot(c, 0, 0, x + r() * w, y + h * (.5 + r() * .5), 10 + r() * 30, 'rgba(60,52,38,.5)', false)
    for (let i = 0; i < 26; i++) { c.fillStyle = ['#5a4a26', '#6a4e22', '#b9b3a2'][Math.floor(r() * 3)]; c.save(); c.translate(x + r() * w, y + h * (.4 + r() * .6)); c.rotate(r() * 6); c.fillRect(-5, -2, 10, 4); c.restore() } }
  { const [x, y, w, h] = cast.plain
    c.fillStyle = '#d2d0cc'; c.fillRect(x - 8, y - 8, w + 16, h + 16)
    speckle(c, x - 8, y - 8, w + 16, h + 16, r, 2600, ['rgba(0,0,0,.16)', 'rgba(140,80,40,.2)', 'rgba(255,255,255,.1)'], 3) }
}

export function roadPaints() {
  const named = <M extends T.Material>(m: M, name: string, order: number) => { m.name = 'road-' + name; m.userData.order = order; return m }
  return {
    laid: named(painted(1024, 1024, patches, { clear: true, rough: .95, bump: .006 }), 'laid', 1),
    marks: named(painted(1024, 1024, marks, { clear: true, rough: .88, bump: .003 }), 'marks', 2),
    iron: named(painted(1024, 512, iron, { rough: .6, metal: .35, bump: .004 }), 'iron', 3),
  }
}
export type RoadPaints = ReturnType<typeof roadPaints>
