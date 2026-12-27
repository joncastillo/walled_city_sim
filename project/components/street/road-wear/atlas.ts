import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// One picture that holds every mark laid on a used road and pavement, so they all draw together. Each cell is
// painted once; `cell(name)` gives its place in the picture as texture coordinates.
type Pen = CanvasRenderingContext2D
type Draw = (c: Pen, w: number, h: number, r: () => number) => void

const TAU = Math.PI * 2
const rgba = (tone: string, alpha: number) => `rgba(${tone},${alpha})`

function blot(c: Pen, x: number, y: number, rx: number, ry: number, tone: string, alpha: number, hard = 0) {
  c.save()
  c.translate(x, y)
  c.scale(1, ry / rx)
  const f = c.createRadialGradient(0, 0, rx * hard, 0, 0, rx)
  f.addColorStop(0, rgba(tone, alpha))
  f.addColorStop(1, rgba(tone, 0))
  c.fillStyle = f
  c.fillRect(-rx, -rx, rx * 2, rx * 2)
  c.restore()
}
function specks(c: Pen, r: () => number, x: number, y: number, w: number, h: number, n: number, tones: string[], small = 1, big = 3) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[Math.floor(r() * tones.length)]
    c.fillRect(x + r() * w, y + r() * h, small + r() * (big - small), small + r() * (big - small))
  }
}
// A ragged closed outline round a rectangle, its edges wandering by `rough` pixels.
function ragged(c: Pen, r: () => number, x: number, y: number, w: number, h: number, rough: number, step = 22) {
  c.beginPath()
  const j = () => (r() - .5) * rough * 2
  for (let at = 0; at < w; at += step) c.lineTo(x + at, y + j())
  for (let at = 0; at < h; at += step) c.lineTo(x + w + j(), y + at)
  for (let at = w; at > 0; at -= step) c.lineTo(x + at, y + h + j())
  for (let at = h; at > 0; at -= step) c.lineTo(x + j(), y + at)
  c.closePath()
}
export function crack(c: Pen, r: () => number, x: number, y: number, angle: number, length: number, width: number, style: string) {
  c.strokeStyle = style
  c.lineCap = 'round'
  for (let went = 0; went < length; went += 9) {
    const nx = x + Math.cos(angle) * 9 + (r() - .5) * 7, ny = y + Math.sin(angle) * 9 + (r() - .5) * 7
    c.lineWidth = width * (.45 + r() * .8)
    c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke()
    if (r() < .05 && width > 1.2) crack(c, r, nx, ny, angle + (r() < .5 ? .9 : -.9), length * .25, width * .55, style)
    x = nx; y = ny
    angle += (r() - .5) * .34
  }
}
// Fresh aggregate inside the current path: what a patch of newer or older asphalt is made of.
function asphaltFill(c: Pen, r: () => number, w: number, h: number, base: string, alpha: number) {
  c.fillStyle = rgba(base, alpha)
  c.fill()
  c.save()
  c.clip()
  for (let i = 0; i < 26; i++) blot(c, r() * w, r() * h, 20 + r() * 80, 12 + r() * 40, r() < .5 ? '0,0,0' : '130,124,112', .08 + r() * .14)
  specks(c, r, 0, 0, w, h, w * h / 28, ['rgba(150,144,130,.34)', 'rgba(14,13,11,.55)', 'rgba(100,92,78,.4)'], 1, 3.2)
  c.restore()
}
// A sawn and sealed repair: straight edges, a black bitumen seam round it that has run and been trodden.
function repair(base: string, alpha: number, seam: number): Draw {
  return (c, w, h, r) => {
    ragged(c, r, 12, 12, w - 24, h - 24, 2.2, 40)
    asphaltFill(c, r, w, h, base, alpha)
    // Tyres and feet have carried dust over it and rubbed the seam off in places.
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = rgba('10,9,8', pass ? .5 : .34)
      c.lineWidth = seam * (pass ? .35 : .9)
      ragged(c, r, 12, 12, w - 24, h - 24, 3, 27)
      c.stroke()
    }
    for (let i = 0; i < 14; i++) blot(c, r() * w, r() * h, 30 + r() * w * .18, 16 + r() * h * .2, '150,140,120', .07 + r() * .16)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 60; i++) blot(c, r() * w, r() < .5 ? 12 : h - 12, 5 + r() * 16, 3 + r() * 8, '0,0,0', .5 + r() * .5)
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 16; i++) blot(c, 12 + r() * (w - 24), r() < .5 ? 12 : h - 12, 6 + r() * 12, 4 + r() * 6, '8,7,6', .75, .5)
    for (let i = 0; i < 3; i++) crack(c, r, 20 + r() * (w - 40), 16, Math.PI / 2 + (r() - .5), 30 + r() * h * .6, 1.6, rgba('8,7,6', .7))
  }
}
// The stain a cast iron cover leaves: rust washed out unevenly round it, then the dark seam of its bed.
function rustHalo(c: Pen, r: () => number, m: number, reach: number) {
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, d = reach * (.62 + r() * r() * .26)
    blot(c, m + Math.cos(a) * d, m + Math.sin(a) * d, 10 + r() * reach * .2, 8 + r() * reach * .14, r() < .7 ? '122,62,24' : '156,96,36', .14 + r() * .3)
  }
  for (let i = 0; i < 5; i++) {
    const x = m + (r() - .5) * reach
    blot(c, x, m + reach * .72, 7 + r() * 9, reach * .26, '112,56,22', .4)
  }
}
function iron(c: Pen, r: () => number, m: number, reach: number) {
  specks(c, r, m - reach, m - reach, reach * 2, reach * 2, 260, ['rgba(128,66,26,.6)', 'rgba(20,18,14,.6)', 'rgba(150,140,120,.35)'], 1.5, 5)
}

const cells: [string, number, number, Draw][] = [
  ['manhole', 384, 384, (c, w, h, r) => {
    const m = w / 2
    rustHalo(c, r, m, 176)
    const disc = (radius: number, fill: string) => { c.beginPath(); c.arc(m, m, radius, 0, TAU); c.fillStyle = fill; c.fill() }
    disc(142, '#16140f'); disc(132, '#5e564a'); disc(120, '#24211c'); disc(114, '#4a4236')
    c.save(); c.beginPath(); c.arc(m, m, 102, 0, TAU); c.clip()
    for (let y = m - 112; y < m + 112; y += 26) for (let x = m - 112 + ((y / 26 | 0) % 2) * 13; x < m + 112; x += 26) {
      c.fillStyle = '#7d7362'; c.fillRect(x, y, 16, 8)
      c.fillStyle = '#211e19'; c.fillRect(x, y + 8, 16, 3)
    }
    iron(c, r, m, 108)
    for (let i = 0; i < 9; i++) blot(c, m + (r() - .5) * 180, m + (r() - .5) * 180, 16 + r() * 40, 12 + r() * 30, '96,82,58', .55)
    c.restore()
    c.fillStyle = '#0e0d0a'; c.fillRect(m - 74, m - 6, 22, 12); c.fillRect(m + 52, m - 6, 22, 12)
  }],
  ['hatch', 384, 384, (c, w, h, r) => {
    const m = w / 2
    rustHalo(c, r, m, 172)
    c.fillStyle = '#17150f'; c.fillRect(m - 126, m - 126, 252, 252)
    c.fillStyle = '#554d40'; c.fillRect(m - 116, m - 116, 232, 232)
    c.fillStyle = '#26221d'; c.fillRect(m - 104, m - 104, 208, 208)
    c.fillStyle = '#4c4438'; c.fillRect(m - 98, m - 98, 196, 196)
    c.fillRect(m - 98, m - 3, 196, 6)
    for (let x = 0; x < 7; x++) for (let y = 0; y < 7; y++) {
      c.fillStyle = '#766d5b'
      c.fillRect(m - 90 + x * 27, m - 90 + y * 27, (x + y) % 2 ? 19 : 7, (x + y) % 2 ? 7 : 19)
    }
    c.fillStyle = '#1c1a15'; c.fillRect(m - 98, m - 2, 196, 4)
    iron(c, r, m, 100)
    for (let i = 0; i < 10; i++) blot(c, m + (r() - .5) * 170, m + (r() - .5) * 170, 14 + r() * 36, 10 + r() * 26, '92,80,58', .55)
  }],
  // The stain alone, for iron that is already there.
  ['halo', 256, 256, (c, w, h, r) => {
    const m = w / 2
    for (let i = 0; i < 90; i++) {
      const a = r() * TAU, d = 68 + r() * r() * 40
      blot(c, m + Math.cos(a) * d, m + Math.sin(a) * d, 8 + r() * 22, 7 + r() * 17, r() < .55 ? '98,62,36' : '34,28,20', .12 + r() * .22)
    }
  }],
  ['valve', 192, 192, (c, w, h, r) => {
    const m = w / 2
    for (let i = 0; i < 36; i++) blot(c, m + (r() - .5) * 90, m + (r() - .5) * 90, 8 + r() * 18, 6 + r() * 14, '118,62,26', .24)
    c.fillStyle = '#6a6356'; ragged(c, r, 40, 40, 112, 112, 3, 18); c.fill()
    specks(c, r, 40, 40, 112, 112, 500, ['rgba(40,36,28,.5)', 'rgba(170,162,145,.4)'])
    c.beginPath(); c.arc(m, m, 38, 0, TAU); c.fillStyle = '#1a1813'; c.fill()
    c.beginPath(); c.arc(m, m, 31, 0, TAU); c.fillStyle = '#514a3d'; c.fill()
    c.fillStyle = '#7b715e'; c.fillRect(m - 22, m - 5, 44, 10)
    iron(c, r, m, 30)
  }],
  ['trenchNew', 1024, 200, repair('24,23,21', .9, 11)],
  ['trenchOld', 1024, 200, repair('104,97,82', .72, 7)],
  ['patch', 512, 352, repair('34,32,28', .84, 14)],
  ['patchPale', 512, 352, repair('128,118,98', .66, 6)],
  ['pothole', 384, 288, (c, w, h, r) => {
    for (let i = 0; i < 24; i++) {
      const a = r() * TAU
      blot(c, w / 2 + Math.cos(a) * 96 * r(), h / 2 + Math.sin(a) * 62 * r(), 34 + r() * 50, 22 + r() * 34, '18,16,13', .75, .66)
    }
    specks(c, r, w * .24, h * .24, w * .52, h * .52, 900, ['rgba(150,142,126,.7)', 'rgba(8,8,7,.7)'], 2, 5)
    for (let i = 0; i < 7; i++) { const a = r() * TAU; crack(c, r, w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 66, a, 30 + r() * 40, 2.2, rgba('8,7,6', .8)) }
  }],
  ['crazed', 512, 384, (c, w, h, r) => {
    const at = (x: number, y: number) => [x + (r() - .5) * 30, y + (r() - .5) * 26]
    const net: number[][][] = []
    for (let j = 0; j < 9; j++) net.push(Array.from({ length: 11 }, (_, i) => at(40 + i * 43 + (j % 2) * 20, 34 + j * 39)))
    for (let j = 0; j < 9; j++) for (let i = 0; i < 11; i++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
      const a = net[j][i], b = net[j + dy]?.[i + dx]
      // Crazing is thickest in the middle of the wheel path and dies out at the edges.
      const off = Math.hypot((a[0] - w / 2) / (w / 2), (a[1] - h / 2) / (h / 2))
      if (b && r() > off * .85 && r() < .72) crack(c, r, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]), 2.4 - off, rgba('9,8,7', .85 - off * .3))
    }
  }],
  ['seam', 1024, 96, (c, w, h, r) => {
    let y = h / 2
    for (let x = 12; x < w - 12; x += 14) {
      const next = Math.max(24, Math.min(h - 24, y + (r() - .5) * 16)), end = Math.min(1, Math.min(x - 8, w - x - 8) / 90)
      c.lineCap = 'round'
      c.strokeStyle = rgba('9,8,7', .88); c.lineWidth = (5 + r() * 9) * end
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14, next); c.stroke()
      if (r() < .1) blot(c, x, y, 8 + r() * 14, 6 + r() * 9, '9,8,7', .85, .6)
      y = next
    }
  }],
  ['oil', 512, 288, (c, w, h, r) => {
    blot(c, w * .5, h * .5, 190, 100, '12,10,7', .42)
    for (let i = 0; i < 9; i++) blot(c, w * .5 + (r() - .5) * 200, h * .5 + (r() - .5) * 90, 24 + r() * 50, 16 + r() * 32, '8,7,5', .75, .35)
    for (let i = 0; i < 120; i++) {
      const x = w * .5 + (r() - .5) * (r() < .8 ? 260 : 440), y = h * .5 + (r() - .5) * (r() < .8 ? 130 : 210), s = 2 + r() * r() * 13
      blot(c, x, y, s, s * (.7 + r() * .3), '7,6,4', .9, .55)
    }
    c.lineWidth = 4
    for (const tone of ['86,70,116', '50,106,108', '132,116,62']) {
      c.strokeStyle = rgba(tone, .2)
      c.beginPath(); c.ellipse(w * .56 + (r() - .5) * 60, h * .54, 46 + r() * 30, 26 + r() * 16, r(), 0, TAU); c.stroke()
    }
  }],
  ['gutter', 1024, 200, (c, w, h, r) => {
    // The top edge lies against the kerb; the ends taper so lengths join without a step.
    const fade = c.createLinearGradient(0, 0, 0, h)
    fade.addColorStop(0, rgba('20,15,9', .92)); fade.addColorStop(.28, rgba('44,34,20', .6)); fade.addColorStop(.7, rgba('60,48,30', .16)); fade.addColorStop(1, rgba('60,48,30', 0))
    c.fillStyle = fade; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 40; i++) blot(c, 70 + r() * (w - 140), r() * r() * 110, 18 + r() * 52, 8 + r() * 22, r() < .5 ? '24,18,10' : '112,92,62', .25 + r() * .4)
    for (let i = 0; i < 5200; i++) {
      const y = r() * r() * r() * h * .85 + 2
      c.fillStyle = ['rgba(150,132,98,.85)', 'rgba(16,13,9,.85)', 'rgba(104,82,50,.85)', 'rgba(130,124,108,.8)'][Math.floor(r() * 4)]
      c.beginPath(); c.arc(r() * w, y, .7 + r() * r() * 3.4, 0, TAU); c.fill()
    }
    for (let i = 0; i < 90; i++) {
      // Paper scraps, peel, leaves and matchsticks washed against the stone.
      c.save()
      c.translate(20 + r() * (w - 40), 6 + r() * r() * 86)
      c.rotate(r() * TAU)
      const kind = r()
      c.fillStyle = kind < .4 ? rgba('205,198,178', .9) : kind < .6 ? rgba('186,108,30', .9) : kind < .85 ? rgba('92,86,34', .95) : rgba('168,48,34', .9)
      if (kind > .6 && kind < .85) { c.beginPath(); c.ellipse(0, 0, 5 + r() * 9, 2 + r() * 4, 0, 0, TAU); c.fill() }
      else c.fillRect(-4, -3, 4 + r() * 12, 3 + r() * 6)
      c.restore()
    }
  }],
  ['gum', 384, 384, (c, w, h, r) => {
    for (let i = 0; i < 34; i++) {
      const x = w / 2 + (r() - .5) * (r() + .2) * 290, y = h / 2 + (r() - .5) * (r() + .2) * 290, s = 3 + r() * r() * 8
      const old = r() < .8
      blot(c, x, y, s * 1.7, s * 1.5, '40,34,24', .24)
      c.fillStyle = old ? rgba('30,27,22', .5 + r() * .4) : rgba(r() < .5 ? '206,198,184' : '178,128,132', .75)
      c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, d = s * (.72 + r() * .5); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .85) }
      c.fill()
    }
  }],
  ['spill', 384, 384, (c, w, h, r) => {
    // Broth, tea and grease thrown out at a stall: a main pool, its tide line, and drops flung from it.
    for (let i = 0; i < 11; i++) {
      const x = w / 2 + (r() - .5) * 120, y = h / 2 + (r() - .5) * 120, s = 30 + r() * 62
      blot(c, x, y, s, s * (.6 + r() * .4), '30,22,12', .5, .72)
    }
    for (let i = 0; i < 240; i++) {
      const a = r() * TAU, d = 50 + r() * r() * 132, s = 1.2 + r() * r() * 7
      blot(c, w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, s, s, '24,18,10', .8, .5)
    }
    for (let i = 0; i < 5; i++) blot(c, w / 2 + (r() - .5) * 150, h / 2 + (r() - .5) * 150, 10 + r() * 18, 8 + r() * 14, '8,6,4', .85, .5)
  }],
  ['cement', 512, 352, (c, w, h, r) => {
    ragged(c, r, 30, 30, w - 60, h - 60, 9, 26)
    c.fillStyle = rgba('112,105,91', .72); c.fill()
    c.save(); c.clip()
    for (let i = 0; i < 40; i++) blot(c, r() * w, r() * h, 20 + r() * 70, 14 + r() * 46, r() < .5 ? '68,60,46' : '182,176,160', .12 + r() * .24)
    specks(c, r, 0, 0, w, h, 4200, ['rgba(60,54,42,.5)', 'rgba(196,190,174,.45)'], 1, 3)
    for (let i = 0; i < 9; i++) crack(c, r, 40 + r() * (w - 80), 34, Math.PI / 2 + (r() - .5) * .8, 20 + r() * 60, 1.2, rgba('50,44,34', .55))
    c.restore()
    ragged(c, r, 30, 30, w - 60, h - 60, 9, 26)
    c.strokeStyle = rgba('36,30,20', .55); c.lineWidth = 3; c.stroke()
  }],
  ['yellow', 1024, 64, (c, w, h, r) => {
    c.fillStyle = rgba('188,146,42', .88)
    ragged(c, r, 2, 18, w - 4, 28, 4, 20); c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 150; i++) blot(c, r() * w, r() * h, 6 + r() * 60, 4 + r() * 14, '58,50,36', .2 + r() * .6, .3)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 1600; i++) blot(c, r() * w, r() * h, 1 + r() * r() * 9, 1 + r() * r() * 6, '0,0,0', 1, .7)
    for (let i = 0; i < 7; i++) blot(c, r() * w, h / 2, 20 + r() * 60, 30, '0,0,0', 1, .55)
  }],
  // One paving slab each, filling its cell to the middle of the joints round it.
  ...[0, 1, 2].map((n): [string, number, number, Draw] => ['cracked' + n, 256, 224, (c, w, h, r) => {
    for (let i = 0; i < 5; i++) blot(c, 40 + r() * (w - 80), 40 + r() * (h - 80), 30 + r() * 50, 24 + r() * 40, '30,26,18', .1 + r() * .14)
    const from = [[10, 40 + r() * 140], [60 + r() * 130, 10], [10, 10]][n], to = [[w - 10, 40 + r() * 140], [60 + r() * 130, h - 10], [w - 10, h - 10]][n]
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]), long = Math.hypot(to[0] - from[0], to[1] - from[1])
    crack(c, r, from[0] + 2, from[1] + 2, angle, long, 3, rgba('210,204,188', .3))
    crack(c, r, from[0], from[1], angle, long, 3.4, rgba('14,12,8', .92))
    crack(c, r, w / 2, h / 2, angle + 1.5, 90, 2.2, rgba('14,12,8', .8))
    c.save(); c.beginPath(); c.rect(7, 7, w - 14, h - 14); c.clip()
    if (n === 2) { c.fillStyle = rgba('26,22,14', .7); c.beginPath(); c.moveTo(w, 0); c.lineTo(w - 72, 8); c.lineTo(w - 40, 30); c.lineTo(w - 7, 70); c.lineTo(w, 0); c.fill() }
    c.restore()
  }]),
  ...[['slabPale', '156,148,130', .62], ['slabDark', '44,40,34', .55], ['slabRed', '132,90,70', .48]].map(([name, tone, alpha]): [string, number, number, Draw] => [name as string, 256, 224, (c, w, h, r) => {
    // A slab lifted and replaced or reset: its own colour, pointed round with fresh mortar.
    ragged(c, r, 9, 9, w - 18, h - 18, 2, 30)
    c.fillStyle = rgba(tone as string, alpha as number); c.fill()
    specks(c, r, 10, 10, w - 20, h - 20, 1100, ['rgba(20,18,12,.4)', 'rgba(200,194,178,.3)'])
    for (let i = 0; i < 6; i++) blot(c, 30 + r() * (w - 60), 30 + r() * (h - 60), 20 + r() * 44, 16 + r() * 30, '34,28,18', .12 + r() * .18)
    c.strokeStyle = rgba('150,142,122', .6); c.lineWidth = 7; ragged(c, r, 5, 5, w - 10, h - 10, 4, 18); c.stroke()
    c.fillStyle = rgba('8,6,4', .45); c.fillRect(8, 8, w - 16, 5); c.fillRect(8, 8, 5, h - 16)
  }]),
]

const SIZE = 2048, GAP = 8
export function wearAtlas() {
  const at = new Map<string, [number, number, number, number]>()
  // Shelf packing, tallest first.
  let x = GAP, y = GAP, shelf = 0
  const placed = [...cells].sort((a, b) => b[2] - a[2]).map(([name, w, h, draw]) => {
    if (x + w + GAP > SIZE) { x = GAP; y += shelf + GAP; shelf = 0 }
    const spot = { name, x, y, w, h, draw }
    x += w + GAP
    shelf = Math.max(shelf, h)
    return spot
  })
  if (y + shelf > SIZE) throw Error('Road wear atlas is full: ' + (y + shelf))
  for (const s of placed) at.set(s.name, [s.x / SIZE, 1 - (s.y + s.h) / SIZE, (s.x + s.w) / SIZE, 1 - s.y / SIZE])
  const map = canvasMap(SIZE, SIZE, c => {
    for (const s of placed) {
      c.save()
      c.translate(s.x, s.y)
      c.beginPath(); c.rect(0, 0, s.w, s.h); c.clip()
      s.draw(c, s.w, s.h, random(4000 + s.name.length * 31 + s.name.charCodeAt(s.name.length - 1)))
      c.restore()
    }
  }, false, 768)
  return { map, cell: (name: string) => at.get(name)! }
}
