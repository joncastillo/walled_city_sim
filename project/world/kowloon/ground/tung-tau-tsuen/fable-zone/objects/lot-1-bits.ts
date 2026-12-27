import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { rng } from './lot-1-kit'
import { atlas, blotches, runs, speckle, type Draw } from './lot-1-paint'

// One sheet of small pictures used on every lot front: window glass, a window cooler, a door, corrugated sheet,
// mosaic and terrazzo. Painted in code. Also the woven cloth that washing and blinds are cut from.
type C2 = CanvasRenderingContext2D

// Window glass seen from the street: the dark room, a sheen of sky at the top, dust and runs. With a curtain or
// pasted newspaper behind it when asked.
const pane = (kind: 'dark' | 'curtain' | 'paper', seed: number): Draw => (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#6f8088'); g.addColorStop(.3, '#39464b'); g.addColorStop(1, '#161b1d')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  const r = rng(seed)
  if (kind === 'curtain') {
    for (let x = 0; x < w * .62; x += 9) { c.fillStyle = 'rgba(' + (176 + r() * 40) + ',' + (160 + r() * 30) + ',' + (120 + r() * 30) + ',.62)'; c.fillRect(x, 0, 9, h * (.86 + r() * .05)) }
  } else if (kind === 'paper') {
    c.fillStyle = 'rgba(196,186,158,.8)'; c.fillRect(w * .08, h * .1, w * .84, h * .8)
    for (let y = h * .14; y < h * .86; y += 5) { c.fillStyle = 'rgba(60,56,48,' + (.2 + r() * .3) + ')'; c.fillRect(w * .12, y, w * (.3 + r() * .45), 2) }
  } else {
    // A shelf and a few things on it, barely seen.
    c.fillStyle = 'rgba(120,104,80,.25)'; c.fillRect(0, h * .62, w, 5)
    for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(' + (90 + r() * 90) + ',' + (80 + r() * 60) + ',' + (60 + r() * 50) + ',.3)'; c.fillRect(r() * w * .9, h * .62 - 30 * r() - 8, 12 + r() * 16, 38) }
  }
  // Sky sheen across the upper pane.
  c.fillStyle = 'rgba(210,226,232,.13)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, h * .2); c.lineTo(0, h * .46); c.fill()
  runs(c, w, 0, 30, seed + 1, h * .9, '200,196,180', .2)
  blotches(c, w, h, 10, seed + 2, ['rgba(180,172,150,.14)'], .3)
  speckle(c, w, h, 900, seed + 3, .2, 2)
  const foot = c.createLinearGradient(0, h * .8, 0, h); foot.addColorStop(0, 'rgba(150,140,118,0)'); foot.addColorStop(1, 'rgba(150,140,118,.4)')
  c.fillStyle = foot; c.fillRect(0, h * .8, w, h * .2)
}

// The front of a window cooler: louvred grille, a control flap with two knobs, rust creeping from the lower edge.
const coolerFront: Draw = (c, w, h) => {
  c.fillStyle = '#cdc7b3'; c.fillRect(0, 0, w, h)
  c.fillStyle = '#2f2e2a'; c.fillRect(10, 12, w * .68, h - 26)
  for (let y = 14; y < h - 16; y += 7) { c.fillStyle = '#b5af9c'; c.fillRect(10, y, w * .68, 4); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(10, y, w * .68, 1) }
  for (let x = 10 + w * .17; x < w * .68; x += w * .17) { c.fillStyle = '#a39d8a'; c.fillRect(x, 12, 3, h - 26) }
  c.fillStyle = '#8f8a78'; c.fillRect(w * .76, 14, w * .2, h - 30)
  for (const y of [.3, .58]) { c.fillStyle = '#3a3834'; c.beginPath(); c.arc(w * .86, h * y, 11, 0, 7); c.fill(); c.fillStyle = '#c9c4b2'; c.fillRect(w * .86 - 1, h * y - 10, 2, 9) }
  c.fillStyle = '#d9d4c2'; c.fillRect(w * .78, h * .76, w * .16, 9)
  runs(c, w, h * .55, 26, 61, h * .5, '120,62,26', .5)
  blotches(c, w, h, 14, 62, ['rgba(110,58,24,.34)', 'rgba(60,52,40,.22)'], .12)
  speckle(c, w, h, 1500, 63, .16, 2)
  c.strokeStyle = 'rgba(40,36,30,.7)'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, h - 4)
}

// Its side: pressed slots in a painted case, rust along the seams.
const coolerSide: Draw = (c, w, h) => {
  c.fillStyle = '#c2bca8'; c.fillRect(0, 0, w, h)
  for (let y = 26; y < h * .62; y += 9) for (let x = 14; x < w - 30; x += 34) { c.fillStyle = '#34322c'; c.fillRect(x, y, 26, 3); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x, y + 3, 26, 1) }
  runs(c, w, 0, 18, 71, h, '120,62,26', .45)
  blotches(c, w, h, 12, 72, ['rgba(110,58,24,.4)', 'rgba(50,44,36,.25)'], .16)
  speckle(c, w, h, 900, 73, .16, 2)
}

// A flush timber door with two sunk panels, paint worn at the hand and kicked at the foot.
const door: Draw = (c, w, h) => {
  c.fillStyle = '#d8d4c8'; c.fillRect(0, 0, w, h)
  for (let x = 0; x < w; x += 3) { c.fillStyle = 'rgba(60,50,36,' + (.03 + ((x * 7) % 5) * .012) + ')'; c.fillRect(x, 0, 1, h) }
  for (const [y0, y1] of [[.06, .46], [.54, .92]]) {
    c.fillStyle = 'rgba(40,34,26,.2)'; c.fillRect(w * .14, h * y0, w * .72, h * (y1 - y0))
    c.strokeStyle = 'rgba(30,24,18,.55)'; c.lineWidth = 3; c.strokeRect(w * .14, h * y0, w * .72, h * (y1 - y0))
    c.strokeStyle = 'rgba(255,252,240,.4)'; c.lineWidth = 1.5; c.strokeRect(w * .14 + 3, h * y0 + 3, w * .72, h * (y1 - y0))
  }
  blotches(c, w, h, 8, 81, ['rgba(70,56,40,.3)'], .2)
  const foot = c.createLinearGradient(0, h * .8, 0, h); foot.addColorStop(0, 'rgba(50,42,32,0)'); foot.addColorStop(1, 'rgba(50,42,32,.6)')
  c.fillStyle = foot; c.fillRect(0, h * .8, w, h * .2)
  c.fillStyle = 'rgba(90,80,64,.5)'; c.beginPath(); c.ellipse(w * .86, h * .5, 12, 30, 0, 0, 7); c.fill()
  speckle(c, w, h, 2400, 83, .15, 2)
}

// Corrugated galvanised sheet: the rolls shaded, nail rows, rust from the laps and the lower edge.
const sheet: Draw = (c, w, h) => {
  for (let x = 0; x < w; x++) { const v = Math.sin(x / 16 * Math.PI * 2) * .5 + .5, t = Math.round(120 + v * 96); c.fillStyle = 'rgb(' + t + ',' + (t + 2) + ',' + (t + 4) + ')'; c.fillRect(x, 0, 1, h) }
  runs(c, w, 0, 70, 91, h, '120,60,24', .5)
  runs(c, w, h * .5, 40, 92, h * .5, '90,44,18', .5)
  blotches(c, w, h, 26, 93, ['rgba(120,62,26,.4)', 'rgba(70,40,20,.3)', 'rgba(230,232,230,.16)'], .14)
  // Roofing nails with lead washers on every second crest, each weeping a little rust.
  for (let x = 8; x < w; x += 32) for (const y of [10, h / 2, h - 12]) {
    const g = c.createLinearGradient(0, y, 0, y + 22); g.addColorStop(0, 'rgba(110,54,22,.45)'); g.addColorStop(1, 'rgba(110,54,22,0)')
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 1.6, y); c.lineTo(x + 1.6, y); c.lineTo(x + .4, y + 22); c.lineTo(x - .4, y + 22); c.fill()
    c.fillStyle = 'rgba(150,152,150,.9)'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill()
    c.fillStyle = '#3a2a1c'; c.beginPath(); c.arc(x, y, 1.4, 0, 7); c.fill()
  }
  speckle(c, w, h, 2600, 95, .16, 2)
}

// Small square mosaic, as on shop risers of the 1960s and 70s: mostly one colour, odd tiles lighter or darker.
const mosaic: Draw = (c, w, h) => {
  const r = rng(101), n = 16
  c.fillStyle = '#7c7a70'; c.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
    const k = r(), t = k < .12 ? [226, 228, 216] : k < .2 ? [96, 128, 116] : [150 + r() * 16, 186 + r() * 14, 170 + r() * 14]
    c.fillStyle = 'rgb(' + t.map(Math.round).join(',') + ')'; c.fillRect(x + 1, y + 1, n - 2, n - 2)
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(x + 1, y + 1, n - 2, 2)
  }
  blotches(c, w, h, 10, 103, ['rgba(60,50,36,.2)'], .2)
  speckle(c, w, h, 1500, 105, .12, 2)
}

// Terrazzo: marble chips in a grey-green cement, worn dull.
const terrazzo: Draw = (c, w, h) => {
  const r = rng(111)
  c.fillStyle = '#8f9488'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = ['#d9d6cb', '#5c5f58', '#b5a78f', '#efece2', '#74685a'][i % 5]
    c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 3.4, 1 + r() * 2.2, r() * 3, 0, 7); c.fill()
  }
  blotches(c, w, h, 12, 113, ['rgba(40,36,28,.2)'], .2)
}

// White glazed wall tiles with a dado of pale green: the inside of a small clinic or cook shop.
const tiles: Draw = (c, w, h) => {
  const r = rng(121), n = 32
  c.fillStyle = '#8b8a80'; c.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += n) for (let x = 0; x < w; x += n) {
    const t = 214 + r() * 22
    c.fillStyle = 'rgb(' + Math.round(t) + ',' + Math.round(t + 2) + ',' + Math.round(t - 8) + ')'; c.fillRect(x + 1, y + 1, n - 2, n - 2)
    c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x + 3, y + 3, n - 12, 3)
  }
  runs(c, w, 0, 16, 123, h, '110,90,50', .2)
  blotches(c, w, h, 8, 125, ['rgba(90,80,50,.16)'], .25)
}

export type Bits = ReturnType<typeof makeBits>
let made: Bits | undefined
export function bits() { return made ??= makeBits() }

function makeBits() {
  const sheetOf = atlas(1024, {
    pane: [0, 0, 256, 256, pane('dark', 201)], paneCurtain: [256, 0, 256, 256, pane('curtain', 211)], panePaper: [512, 0, 256, 256, pane('paper', 221)],
    coolerSide: [768, 0, 128, 192, coolerSide], coolerFront: [0, 256, 256, 192, coolerFront], door: [256, 256, 192, 384, door],
    sheet: [448, 256, 256, 256, sheet], mosaic: [704, 256, 256, 256, mosaic], terrazzo: [0, 448, 256, 256, terrazzo],
    tiles: [448, 512, 256, 256, tiles], paneGlow: [704, 512, 256, 256, (c, w, h) => { pane('curtain', 231)(c, w, h); c.fillStyle = 'rgba(255,214,150,.28)'; c.fillRect(0, 0, w, h) }],
  })
  // Plain woven cotton, 40 cm square on 512 pixels, pale so the tint colours each garment: warp and weft threads
  // of uneven weight, a few slubs, and the soft marks of wear. The same weave, as heights, gives the bump.
  const weave = (c: C2, relief: boolean) => {
    const r = rng(135)
    c.fillStyle = relief ? '#808080' : '#e9e6de'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i += 2) {
      c.fillStyle = relief ? 'rgba(0,0,0,' + (.25 + r() * .3) + ')' : 'rgba(40,36,30,' + (.025 + r() * .045) + ')'
      c.fillRect(i, 0, 1, 512); c.fillRect(0, i + 1, 512, 1)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = relief ? 'rgba(255,255,255,.35)' : 'rgba(255,252,244,.16)'; const x = r() * 512, y = r() * 512, long = 8 + r() * 40; if (i % 2) c.fillRect(x, y, long, 1.4); else c.fillRect(x, y, 1.4, long) }
    if (relief) return
    blotches(c, 512, 512, 18, 131, ['rgba(60,52,40,.1)', 'rgba(255,255,255,.12)'], .2)
    speckle(c, 512, 512, 5000, 133, .07, 1.2)
  }
  const cloth = canvasMap(512, 512, (c: C2) => weave(c, false)), clothRelief = canvasMap(512, 512, (c: C2) => weave(c, true))
  return {
    rect: sheetOf.rect,
    sheet: new T.MeshStandardMaterial({ map: sheetOf.map, roughness: .7, vertexColors: true }),
    cloth: new T.MeshStandardMaterial({ map: cloth, bumpMap: clothRelief, bumpScale: .35, roughness: .95, vertexColors: true, side: T.DoubleSide }),
  }
}
