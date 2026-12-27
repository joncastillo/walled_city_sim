import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded } from './canvas-lorry-kit'
import { BRUSH, withBrush } from './canvas-lorry-skins'

// Painted pictures for the parked motorbike and bicycles. Every one is drawn in code.
// No photograph of these three machines exists: colours, wear, the plate and all lettering are invented.
type Ctx = CanvasRenderingContext2D
type Rect = [number, number, number, number]

const std = (name: string, map: T.Texture, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ name, map, roughness, metalness, ...more })
const grey = (w: number, h: number, draw: (c: Ctx) => void) => { const map = canvasMap(w, h, draw); map.colorSpace = T.NoColorSpace; return map }

// Dots and short dashes of several tones scattered over a picture.
function speckle(c: Ctx, [x, y, w, h]: Rect, r: () => number, n: number, tones: string[], size = 3, alpha = .2) {
  for (let i = 0; i < n; i++) { c.globalAlpha = alpha * (.3 + r() * .7); c.fillStyle = tones[Math.floor(r() * tones.length)]; c.fillRect(x + r() * w, y + r() * h, 1 + r() * size, 1 + r() * size) }
  c.globalAlpha = 1
}
// Fine scratches, mostly along the picture.
function scratches(c: Ctx, [x, y, w, h]: Rect, r: () => number, n: number, tone: string, long = 40) {
  c.strokeStyle = tone
  for (let i = 0; i < n; i++) {
    const px = x + r() * w, py = y + r() * h, a = (r() - .5) * 1.2, l = 4 + r() * long
    c.globalAlpha = .1 + r() * .3; c.lineWidth = .5 + r()
    c.beginPath(); c.moveTo(px, py); c.lineTo(Math.min(x + w, px + Math.cos(a) * l), Math.min(y + h, Math.max(y, py + Math.sin(a) * l))); c.stroke()
  }
  c.globalAlpha = 1
}
// A chip through paint to rusted steel, with a little stain run below.
function chip(c: Ctx, x: number, y: number, size: number, r: () => number, run = size * 3) {
  const g = c.createLinearGradient(0, y, 0, y + run)
  g.addColorStop(0, 'rgba(110,62,30,.45)'); g.addColorStop(1, 'rgba(110,62,30,0)')
  c.fillStyle = g; c.fillRect(x - size * .5, y, size, run)
  c.fillStyle = '#4a2a18'
  c.beginPath()
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, d = size * (.45 + r() * .6); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .75) }
  c.fill()
  c.fillStyle = 'rgba(150,92,48,.8)'; c.fillRect(x - size * .3, y - size * .25, size * .5, size * .35)
}

// What bright metal and gloss paint mirror: a small picture of the street all round (the sky, the dark city face
// to one side, the pale estate to the other, the road below), so plate reads as plate and not as grey paint.
// It is a painted stand-in, not a capture of the scene.
let around: T.Texture | null = null
function surroundings() {
  if (around) return around
  around = canvasMap(256, 128, c => {
    const r = seeded(391), sky = c.createLinearGradient(0, 0, 0, 64)
    sky.addColorStop(0, '#f4f7f8'); sky.addColorStop(.6, '#cfdbe2'); sky.addColorStop(1, '#b9c2c4')
    c.fillStyle = sky; c.fillRect(0, 0, 256, 64)
    const road = c.createLinearGradient(0, 64, 0, 128)
    road.addColorStop(0, '#4a4944'); road.addColorStop(.3, '#6c6a63'); road.addColorStop(1, '#55534d')
    c.fillStyle = road; c.fillRect(0, 64, 256, 64)
    // The city's face fills half the horizon, tall and dark; the estate's blocks stand lower and paler opposite.
    for (let x = 0; x < 128; x += 6) { const h = 30 + r() * 22; c.fillStyle = ['#2a2724', '#3a352e', '#231f1c'][x / 6 % 3 | 0]; c.fillRect(x, 64 - h, 6, h); c.fillStyle = 'rgba(210,190,140,.25)'; c.fillRect(x + 1, 64 - h + 4 + r() * 20, 3, 2) }
    for (let x = 140; x < 250; x += 22) { const h = 10 + r() * 14; c.fillStyle = '#a8a69a'; c.fillRect(x, 64 - h, 16, h) }
  })
  around.mapping = T.EquirectangularReflectionMapping
  return around
}

// Black stove enamel of a roadster frame, dulled by years outdoors: dust, chips to rust, dried mud. Quarter-metre tile.
function enamel() {
  return std('bikes-enamel', canvasMap(256, 256, c => {
    const r = seeded(301), all: Rect = [0, 0, 256, 256]
    c.fillStyle = '#17181a'; c.fillRect(0, 0, 256, 256)
    speckle(c, all, r, 1800, ['#3b3a36', '#0a0a0b', '#55503f'], 2, .22)
    scratches(c, all, r, 90, '#8a8a84', 30)
    for (let i = 0; i < 26; i++) chip(c, r() * 256, r() * 256, 1.5 + r() * 3.5, r, 6)
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(126,110,84,' + (.08 + r() * .14) + ')'; c.beginPath(); c.ellipse(r() * 256, r() * 256, 6 + r() * 22, 3 + r() * 10, r() * 3, 0, 6.3); c.fill() }
  }), .42, .25, { side: T.DoubleSide, envMap: surroundings(), envMapIntensity: .5 })
}

// Chromium plate that has begun to pit: bright, with brown freckles and a few bare patches. Quarter-metre tile.
function chrome() {
  return std('bikes-chrome', canvasMap(256, 256, c => {
    const r = seeded(311), all: Rect = [0, 0, 256, 256]
    c.fillStyle = '#c3c7c9'; c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 2) { c.fillStyle = 'rgba(' + (r() < .5 ? '255,255,255' : '70,76,80') + ',' + r() * .1 + ')'; c.fillRect(0, y, 256, 2) }
    speckle(c, all, r, 900, ['#6d3f20', '#8b5a30', '#40362c'], 2, .55)
    for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(112,66,34,' + (.2 + r() * .35) + ')'; c.beginPath(); c.ellipse(r() * 256, r() * 256, 2 + r() * 9, 1 + r() * 5, r() * 3, 0, 6.3); c.fill() }
    scratches(c, all, r, 60, '#50565a', 24)
  }), .2, .92, { side: T.DoubleSide, envMap: surroundings(), envMapIntensity: 1.15 })
}

// Cast aluminium of the engine and galvanised wire: flat grey, white bloom, oil mist. Quarter-metre tile.
function alloy() {
  return std('bikes-alloy', canvasMap(128, 128, c => {
    const r = seeded(321), all: Rect = [0, 0, 128, 128]
    c.fillStyle = '#8f908b'; c.fillRect(0, 0, 128, 128)
    speckle(c, all, r, 1400, ['#b9bab4', '#5e5f5a', '#c9c8bc'], 2, .3)
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(38,30,22,' + (.1 + r() * .2) + ')'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 4 + r() * 14, 3 + r() * 9, r() * 3, 0, 6.3); c.fill() }
    speckle(c, all, r, 120, ['#754624'], 3, .5)
  }), .58, .4, { side: T.DoubleSide })
}

// Tyre rubber, 256 x 64: u round the wheel (one block of tread a repeat), v from one bead over the tread to the other.
function rubber() {
  const draw = (c: Ctx, bump: boolean) => {
    const r = seeded(331)
    c.fillStyle = bump ? '#8c8c8c' : '#222221'; c.fillRect(0, 0, 256, 64)
    // A centre rib, two rows of slanted blocks and fine ribs on the walls.
    c.fillStyle = bump ? '#2a2a2a' : '#0c0c0c'
    for (const y of [29, 35]) c.fillRect(0, y - .8, 256, 1.6)
    for (let x = 0; x < 256; x += 32) for (const [y, lean] of [[23, 1], [41, -1]]) { c.save(); c.translate(x + 16, y); c.rotate(lean * .5); c.fillRect(-9, -1.6, 18, 3.2); c.restore(); c.save(); c.translate(x, y); c.rotate(lean * .5); c.fillRect(-9, -1.6, 18, 3.2); c.restore() }
    for (const y of [8, 12, 52, 56]) { c.fillStyle = bump ? '#a6a6a6' : 'rgba(60,60,60,.6)'; c.fillRect(0, y, 256, 1) }
    if (bump) return
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(128,112,90,' + (.05 + r() * .16) + ')'; c.fillRect(r() * 256, r() * 64, 1 + r() * 4, 1 + r() * 2) }
    const dust = c.createLinearGradient(0, 0, 0, 64)
    for (const [at, a] of [[0, .06], [.3, .2], [.5, .08], [.7, .2], [1, .06]]) dust.addColorStop(at, 'rgba(116,102,82,' + a + ')')
    c.fillStyle = dust; c.fillRect(0, 0, 256, 64)
  }
  return std('bikes-rubber', canvasMap(256, 64, c => draw(c, false)), .9, 0, { bumpMap: grey(256, 64, c => draw(c, true)), bumpScale: 1.6 })
}

// The motorbike's paint, 1024 x 512. Left half: red enamel on pressed steel, faded on top, chipped and rusting
// toward the edges (top and bottom of the picture). Right half: the cream plastic of leg shield and side covers,
// yellowed, scuffed grey, with road spray rising from the bottom.
export const paintCells = { red: [0, 0, 512, 512] as Rect, cream: [512, 0, 512, 512] as Rect }
function paint() {
  return std('bikes-paint', canvasMap(1024, 512, c => {
    const r = seeded(341), red: Rect = [0, 0, 512, 512], cream: Rect = [512, 0, 512, 512]
    c.fillStyle = '#9c2219'; c.fillRect(0, 0, 512, 512)
    // Chalky fade in blotches, then dirt.
    for (let i = 0; i < 50; i++) { const x = r() * 512, y = r() * 512, rad = 20 + r() * 70, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(206,120,104,' + (.1 + r() * .16) + ')'); g.addColorStop(1, 'rgba(206,120,104,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
    speckle(c, red, r, 2600, ['#5e120e', '#c8544a', '#3a1c14'], 2, .2)
    scratches(c, red, r, 70, '#cf8a80', 34)
    for (let i = 0; i < 70; i++) { const edge = r() < .7, y = edge ? (r() < .5 ? r() * 70 : 512 - r() * 70) : r() * 512; chip(c, 6 + r() * 500, y, 1.5 + r() * (edge ? 6 : 3), r, 10) }
    for (const [y0, y1] of [[0, 90], [512, 422]]) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(58,44,32,.7)'); g.addColorStop(1, 'rgba(58,44,32,0)'); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), 512, 90) }
    c.fillStyle = '#d9d2bb'; c.fillRect(512, 0, 512, 512)
    for (let i = 0; i < 40; i++) { const x = 512 + r() * 512, y = r() * 512, rad = 20 + r() * 80, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(196,172,112,' + (.1 + r() * .14) + ')'); g.addColorStop(1, 'rgba(196,172,112,0)'); c.fillStyle = g; c.fillRect(Math.max(512, x - rad), y - rad, rad * 2, rad * 2) }
    speckle(c, cream, r, 2200, ['#8d8672', '#f1ecdc', '#5a5548'], 2, .2)
    scratches(c, cream, r, 120, '#77736a', 44)
    // Boot scuffs low down and a crack held with a strip of tape.
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(40,38,34,' + (.1 + r() * .22) + ')'; c.beginPath(); c.ellipse(512 + r() * 512, 300 + r() * 200, 3 + r() * 18, 1 + r() * 4, (r() - .5) * 1.2, 0, 6.3); c.fill() }
    c.strokeStyle = 'rgba(50,46,40,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(905, 340); c.lineTo(925, 372); c.lineTo(918, 398); c.lineTo(934, 430); c.stroke()
    c.fillStyle = 'rgba(128,116,92,.75)'; c.save(); c.translate(921, 384); c.rotate(.3); c.fillRect(-26, -9, 52, 18); c.restore()
    const spray = c.createLinearGradient(0, 512, 0, 300)
    spray.addColorStop(0, 'rgba(84,72,56,.75)'); spray.addColorStop(.5, 'rgba(84,72,56,.22)'); spray.addColorStop(1, 'rgba(84,72,56,0)')
    c.fillStyle = spray; c.fillRect(512, 300, 512, 212)
    speckle(c, [512, 380, 512, 132], r, 900, ['#4c4132'], 3, .4)
  }), .42, .08, { side: T.DoubleSide, envMap: surroundings(), envMapIntensity: .55 })
}

// One sheet of small pictures, 1024 square. cell(name) gives a picture's corners for cellUV.
export const cells = {
  plate: [0, 0, 192, 160], seat: [192, 0, 256, 192], saddle: [448, 0, 192, 128], lamp: [640, 0, 128, 128], speedo: [768, 0, 128, 128],
  tail: [896, 0, 64, 64], amber: [960, 0, 64, 64], reflector: [896, 64, 64, 64], white: [960, 64, 64, 64],
  wing: [640, 128, 256, 64], grease: [896, 128, 64, 64], strap: [960, 128, 64, 64],
  wood: [0, 192, 384, 192], stencil: [384, 192, 256, 74], transfer: [640, 192, 256, 48], seventy: [640, 240, 128, 80], mirror: [768, 240, 128, 80],
  badge: [896, 192, 64, 96], cape: [960, 192, 64, 96],
  sack: [0, 384, 256, 256], paper: [256, 384, 256, 128], rag: [256, 512, 128, 128], tin: [384, 512, 128, 128],
  carton: [512, 384, 256, 256], rope: [768, 384, 128, 128], bottle: [896, 384, 128, 128],
  towel: [0, 640, 128, 320],
} satisfies Record<string, Rect>
export type CellName = keyof typeof cells
export const cell = (name: CellName, inset = 1.5) => { const [x, y, w, h] = cells[name]; return [(x + inset) / 1024, 1 - (y + h - inset) / 1024, (x + w - inset) / 1024, 1 - (y + inset) / 1024] }
export const paintCell = (name: keyof typeof paintCells, inset = 2) => { const [x, y, w, h] = paintCells[name]; return [(x + inset) / 1024, 1 - (y + h - inset) / 512, (x + w - inset) / 1024, 1 - (y + inset) / 512] }
// A part of a cell, in fractions of it: for giving each board of a crate its own stretch of grain.
export const within = (name: CellName, u0: number, v0: number, u1: number, v1: number) => { const [a, b, c2, d] = cell(name); return [a + (c2 - a) * u0, b + (d - b) * v0, a + (c2 - a) * u1, b + (d - b) * v1] }

function sheetOfPictures() {
  const draw = (c: Ctx) => {
    const r = seeded(351)
    const into = (name: CellName, paint: (w: number, h: number, box: Rect) => void) => { const [x, y, w, h] = cells[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); paint(w, h, [0, 0, w, h]); c.restore() }
    c.clearRect(0, 0, 1024, 1024)
    c.fillStyle = '#555'; c.fillRect(0, 0, 1024, 1024)
    // Bits of a transfer rubbed off: holes through to whatever it is stuck on.
    const wornAway = ([x, y, w, h]: Rect, n: number) => { for (let i = 0; i < n; i++) c.clearRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 2) }
    // Hong Kong rear plate for a motorcycle: black on yellow, in two lines. The number is invented.
    into('plate', (w, h, box) => {
      c.fillStyle = '#d9b21c'; c.fillRect(0, 0, w, h)
      c.strokeStyle = '#17150f'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10)
      c.fillStyle = '#15130e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 68px "Arial Narrow", Arial, sans-serif'
      c.fillText('CX', w / 2, 46); c.fillText('3184', w / 2, 112)
      speckle(c, box, r, 500, ['#6a5a30', '#fff2b0'], 2, .25)
      const g = c.createLinearGradient(0, h, 0, h * .4); g.addColorStop(0, 'rgba(70,58,40,.6)'); g.addColorStop(1, 'rgba(70,58,40,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      for (const [x, y] of [[20, 20], [w - 20, 20]]) { c.fillStyle = '#6c6a60'; c.beginPath(); c.arc(x, y, 5, 0, 6.3); c.fill() }
    })
    // The motorbike's seat seen from above, nose to the right: black vinyl, cracked at the edges, one tear taped.
    into('seat', (w, h, box) => {
      c.fillStyle = '#1b1a19'; c.fillRect(0, 0, w, h)
      speckle(c, box, r, 2200, ['#3a3835', '#0b0b0b'], 2, .3)
      // Sheen along the crown and stitched ribs across.
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(.2, 'rgba(120,118,112,0)'); g.addColorStop(.5, 'rgba(120,118,112,.2)'); g.addColorStop(.8, 'rgba(120,118,112,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      for (let x = 34; x < w - 20; x += 22) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x, 14, 2, h - 28); c.fillStyle = 'rgba(110,108,100,.25)'; c.fillRect(x + 2, 14, 1, h - 28) }
      c.strokeStyle = 'rgba(150,140,120,.5)'
      for (let i = 0; i < 60; i++) { const x = r() * w, y = r() < .5 ? r() * 30 : h - r() * 30; c.lineWidth = .6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 16, y + (r() - .5) * 10); c.stroke() }
      c.fillStyle = '#b79a52'; c.beginPath(); c.moveTo(70, 118); c.lineTo(92, 112); c.lineTo(104, 122); c.lineTo(84, 130); c.fill()
      c.fillStyle = 'rgba(42,40,38,.92)'; c.save(); c.translate(90, 120); c.rotate(-.25); c.fillRect(-34, -10, 68, 20); c.restore()
    })
    // A leather bicycle saddle from above, nose to the right: dark brown, polished pale where it is sat on.
    into('saddle', (w, h, box) => {
      c.fillStyle = '#2c1d14'; c.fillRect(0, 0, w, h)
      for (const [x, y] of [[62, 38], [62, 90]]) { const g = c.createRadialGradient(x, y, 2, x, y, 46); g.addColorStop(0, 'rgba(150,104,62,.6)'); g.addColorStop(1, 'rgba(150,104,62,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h) }
      speckle(c, box, r, 1200, ['#120b07', '#5a3c26'], 2, .3)
      c.strokeStyle = 'rgba(12,8,6,.6)'
      for (let i = 0; i < 50; i++) { const x = r() * w, y = r() * h; c.lineWidth = .5 + r() * .5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 22, y + (r() - .5) * 14); c.stroke() }
      for (const [x, y] of [[16, 26], [16, 64], [16, 102], [176, 64]]) { c.fillStyle = '#9c8a5c'; c.beginPath(); c.arc(x, y, 4, 0, 6.3); c.fill() }
    })
    // Headlamp: fluted glass over a dull reflector and a bulb.
    into('lamp', (w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2)
      g.addColorStop(0, '#f1ecd2'); g.addColorStop(.18, '#b9b7a6'); g.addColorStop(.7, '#8f948f'); g.addColorStop(1, '#5c615f')
      c.fillStyle = g; c.fillRect(0, 0, w, h)
      for (let x = 4; x < w; x += 7) { c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x, 0, 2, h); c.fillStyle = 'rgba(30,40,44,.22)'; c.fillRect(x + 3, 0, 2, h) }
      for (let y = 20; y < h; y += 26) { c.fillStyle = 'rgba(40,50,54,.25)'; c.fillRect(0, y, w, 1.5) }
      c.fillStyle = 'rgba(120,104,70,.3)'; c.fillRect(0, h * .7, w, h * .3)
    })
    // Speedometer: white figures on black, a red needle resting at nought.
    into('speedo', (w, h) => {
      c.fillStyle = '#b4b6b2'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#0f1011'; c.beginPath(); c.arc(w / 2, h / 2, 56, 0, 6.3); c.fill()
      c.fillStyle = '#e4e2d6'; c.strokeStyle = '#e4e2d6'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 11px Arial, sans-serif'
      for (let i = 0; i <= 8; i++) { const a = Math.PI * .8 + i / 8 * Math.PI * 1.4; c.lineWidth = 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 52, h / 2 + Math.sin(a) * 52); c.lineTo(w / 2 + Math.cos(a) * 44, h / 2 + Math.sin(a) * 44); c.stroke(); c.fillText(String(i * 10), w / 2 + Math.cos(a) * 34, h / 2 + Math.sin(a) * 34) }
      c.font = '700 8px Arial, sans-serif'; c.fillText('km/h', w / 2, h / 2 + 22)
      c.fillStyle = '#c22a1c'; c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI * .8); c.fillRect(-6, -1.5, 50, 3); c.restore()
      c.fillStyle = 'rgba(200,196,170,.2)'; c.fillRect(0, 0, w, h)
    })
    const lens = (name: CellName, tone: string, dark: string) => into(name, (w, h, box) => {
      c.fillStyle = tone; c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 6) for (let x = (y / 6 % 2) * 3; x < w; x += 6) { c.fillStyle = dark; c.fillRect(x, y, 3, 3); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 3, y + 3, 2, 2) }
      speckle(c, box, r, 80, ['#6b5a44'], 3, .4)
    })
    lens('tail', '#a81812', '#6c0c0a'); lens('amber', '#d08a16', '#96580a'); lens('reflector', '#c0201a', '#7a0e0c')
    // The white tail a rear mudguard had to carry, yellowed and chipped.
    into('white', (w, h, box) => { c.fillStyle = '#d6d1bd'; c.fillRect(0, 0, w, h); speckle(c, box, r, 260, ['#6e6a5c', '#1a1a1a', '#8a5a34'], 3, .5) })
    // Maker's mark for the leg shield and "70" for the side covers (the model the brief names).
    into('wing', (w, h, box) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#a3241a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 44px Arial, sans-serif'; c.fillText('HONDA', w / 2, h / 2 + 2)
      wornAway(box, 260)
    })
    into('seventy', (w, h, box) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#2a2a2c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 26px Arial, sans-serif'; c.fillText('HONDA', w / 2, 24)
      c.fillStyle = '#a3241a'; c.font = 'italic 900 40px Arial, sans-serif'; c.fillText('70', w / 2, 56)
      wornAway(box, 160)
    })
    into('mirror', (w, h, box) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#9fb0b8'); g.addColorStop(.5, '#c8d2d4'); g.addColorStop(1, '#727c80'); c.fillStyle = g; c.fillRect(0, 0, w, h); speckle(c, box, r, 200, ['#4c4a44'], 2, .4) })
    // Chain: black grease and grit over brown steel.
    into('grease', (w, h, box) => { c.fillStyle = '#231d17'; c.fillRect(0, 0, w, h); speckle(c, box, r, 500, ['#5a3a22', '#0a0908', '#6e675a'], 3, .6) })
    // Strips cut from an old inner tube, used as straps.
    into('strap', (w, h, box) => { c.fillStyle = '#1e1d1c'; c.fillRect(0, 0, w, h); speckle(c, box, r, 400, ['#44423e', '#0a0a0a', '#6c6252'], 3, .4); c.fillStyle = 'rgba(120,116,108,.2)'; c.fillRect(0, h * .4, w, 3) })
    // Sawn deal boards of a crate, grain along the picture, grey with weather and dark at old nail holes.
    into('wood', (w, h, box) => {
      c.fillStyle = '#93764e'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 260; i++) { const y = r() * h; c.strokeStyle = i % 3 ? 'rgba(66,46,24,' + (.15 + r() * .3) + ')' : 'rgba(206,180,134,' + (.1 + r() * .25) + ')'; c.lineWidth = .5 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 8 - 4, w * .6, y + r() * 8 - 4, w, y + r() * 6 - 3); c.stroke() }
      for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h; c.fillStyle = 'rgba(52,34,18,.7)'; c.beginPath(); c.ellipse(x, y, 5 + r() * 6, 3 + r() * 3, 0, 0, 6.3); c.fill() }
      c.fillStyle = 'rgba(110,110,104,.28)'; c.fillRect(0, 0, w, h)
      speckle(c, box, r, 900, ['#3e3122', '#b9a886'], 3, .3)
    })
    // A crate board with the owner's stencil. The firm is invented: 合興辦館 (Hop Hing provisions) and a telephone number.
    into('stencil', (w, h, box) => {
      c.fillStyle = '#9a7c52'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 120; i++) { const y = r() * h; c.strokeStyle = i % 3 ? 'rgba(66,46,24,' + (.15 + r() * .3) + ')' : 'rgba(206,180,134,' + (.1 + r() * .25) + ')'; c.lineWidth = .5 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 8 - 4, w * .6, y + r() * 8 - 4, w, y + r() * 6 - 3); c.stroke() }
      c.fillStyle = 'rgba(122,24,18,.82)'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '700 40px ' + BRUSH; c.fillText('\u5408\u8208\u8fa6\u9928', w / 2, 25)
      c.font = '700 17px Arial, sans-serif'; c.fillText('3-824617', w / 2, 60)
      c.fillStyle = 'rgba(110,110,104,.22)'; c.fillRect(0, 0, w, h)
      speckle(c, box, r, 900, ['#9a7c52', '#3e3122'], 3, .45)
    })
    // Gold transfer for a bicycle's down tube. The make is invented: 永利 Wing Lee.
    into('transfer', (w, h, box) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = '#b9984a'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '700 30px ' + BRUSH; c.fillText('\u6c38\u5229', 44, h / 2 + 1)
      c.font = 'italic 700 24px Georgia, serif'; c.fillText('WING LEE', 160, h / 2 + 1)
      c.strokeStyle = '#b9984a'; c.lineWidth = 1.5; c.strokeRect(4, 4, w - 8, h - 8)
      wornAway(box, 420)
    })
    // Brass head badge of the same invented make.
    into('badge', (w, h, box) => {
      c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#a8873e'; c.beginPath(); c.ellipse(w / 2, h / 2, 26, 42, 0, 0, 6.3); c.fill()
      c.fillStyle = '#5a1c14'; c.beginPath(); c.ellipse(w / 2, h / 2, 19, 34, 0, 0, 6.3); c.fill()
      c.fillStyle = '#c7a858'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 24px ' + BRUSH; c.fillText('\u6c38', w / 2, h / 2 - 15); c.fillText('\u5229', w / 2, h / 2 + 15)
      speckle(c, box, r, 200, ['#3a2c18', '#1a1a1a'], 2, .5)
    })
    // A rolled rain cape of dark green oilcloth.
    into('cape', (w, h, box) => { c.fillStyle = '#2d3a2c'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) { c.fillStyle = 'rgba(10,14,10,.5)'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(120,134,112,.22)'; c.fillRect(0, y + 3, w, 2) } speckle(c, box, r, 300, ['#6a705c', '#10140f'], 3, .35) })
    // A folded jute sack.
    into('sack', (w, h, box) => {
      c.fillStyle = '#a89064'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const over = (x + y) / 3 % 2 < 1; c.fillStyle = over ? 'rgba(236,214,160,' + (.05 + r() * .18) + ')' : 'rgba(70,50,24,' + (.06 + r() * .22) + ')'; c.fillRect(x, y, 3, 3) }
      c.fillStyle = 'rgba(40,62,110,.5)'; c.fillRect(0, 96, w, 7); c.fillRect(0, 150, w, 7)
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(60,46,28,' + (.06 + r() * .1) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 8 + r() * 30, 4 + r() * 14, r(), 0, 6.3); c.fill() }
      speckle(c, box, r, 300, ['#4c3a22'], 3, .3)
    })
    // A folded newspaper: grey columns and a block of headline, too small to read. The paper is invented.
    into('paper', (w, h, box) => {
      c.fillStyle = '#cfc8b2'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#8f1d18'; c.fillRect(8, 8, 26, 100)
      c.fillStyle = '#26221d'; c.font = '700 22px ' + BRUSH; c.textBaseline = 'top'; c.textAlign = 'left'
      for (const [i, ch] of ['\u6771', '\u982d', '\u65e5', '\u5831'].entries()) c.fillText(ch, 40, 8 + i * 25)
      for (let col = 0; col < 9; col++) for (let y = 10; y < h - 8; y += 4) { if (r() < .12) continue; c.fillStyle = 'rgba(40,36,30,' + (.35 + r() * .35) + ')'; c.fillRect(72 + col * 20, y, 15, 2) }
      c.fillStyle = 'rgba(60,54,44,.5)'; c.fillRect(150, 16, 62, 44)
      const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(120,100,60,.25)'); g.addColorStop(.3, 'rgba(120,100,60,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      speckle(c, box, r, 200, ['#7a705a'], 3, .3)
    })
    // An oily cotton rag.
    into('rag', (w, h, box) => { c.fillStyle = '#8f8a78'; c.fillRect(0, 0, w, h); for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(28,24,20,' + (.12 + r() * .3) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 26, 4 + r() * 14, r() * 3, 0, 6.3); c.fill() } for (let x = 0; x < w; x += 16) { c.fillStyle = 'rgba(60,84,120,.35)'; c.fillRect(x, 0, 3, h) } speckle(c, box, r, 400, ['#c9c4b0', '#3a362e'], 2, .3) })
    // A square cooking-oil tin with a paper label, wrapped once round. The brand is invented: 金鼎 (Golden Tripod).
    into('tin', (w, h, box) => {
      c.fillStyle = '#b3a36a'; c.fillRect(0, 0, w, h)
      c.fillStyle = '#b3281c'; c.fillRect(0, 22, w, 84)
      c.fillStyle = '#e9d68a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 40px ' + BRUSH
      for (const x of [32, 96]) { c.fillText('\u91d1', x, 50); c.fillText('\u9f0e', x, 86) }
      speckle(c, box, r, 400, ['#5c4424', '#e8dfb8'], 3, .35)
      for (let i = 0; i < 8; i++) chip(c, r() * w, r() * h, 2 + r() * 3, r, 8)
    })
    // Corrugated board of a carton, printed in one colour. The brand is invented: 雙喜 (Double Happiness) soy sauce.
    into('carton', (w, h, box) => {
      c.fillStyle = '#b08d5a'; c.fillRect(0, 0, w, h)
      for (let x = 0; x < w; x += 4) { c.fillStyle = 'rgba(80,56,26,' + (.04 + r() * .08) + ')'; c.fillRect(x, 0, 1.5, h) }
      c.fillStyle = 'rgba(30,60,110,.8)'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '700 70px ' + BRUSH; c.fillText('\u96d9\u559c', w / 2, 84)
      c.font = '700 34px ' + BRUSH; c.fillText('\u751f\u62bd\u738b', w / 2, 156)
      c.font = '700 16px Arial, sans-serif'; c.fillText('24 x 500 ML', w / 2, 204)
      c.strokeStyle = 'rgba(30,60,110,.7)'; c.lineWidth = 3; c.strokeRect(14, 14, w - 28, h - 28)
      for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(60,44,24,' + (.08 + r() * .14) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 8 + r() * 30, 4 + r() * 12, r() * 3, 0, 6.3); c.fill() }
      speckle(c, box, r, 500, ['#6a4c26', '#d4b98a'], 3, .3)
    })
    // Hemp rope: strands slanting across, u along the rope.
    into('rope', (w, h, box) => {
      c.fillStyle = '#a68c5c'; c.fillRect(0, 0, w, h)
      for (let x = -h; x < w + h; x += 9) { c.strokeStyle = 'rgba(62,44,22,.75)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, h); c.lineTo(x + h * .6, 0); c.stroke(); c.strokeStyle = 'rgba(226,204,156,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4, h); c.lineTo(x + 4 + h * .6, 0); c.stroke() }
      speckle(c, box, r, 500, ['#4a3820', '#d0bc8e'], 2, .35)
    })
    // A thin cotton face towel (for the porter of the handcart): off-white terry, a red and a blue stripe at each
    // end, grey with sweat along the middle where it lies on the neck.
    into('towel', (w, h, box) => {
      c.fillStyle = '#d6d2c2'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { c.fillStyle = (x + y) / 2 % 2 < 1 ? 'rgba(255,255,250,' + r() * .25 + ')' : 'rgba(90,84,70,' + r() * .2 + ')'; c.fillRect(x, y, 2, 2) }
      for (const y of [18, h - 30]) { c.fillStyle = 'rgba(160,44,36,.75)'; c.fillRect(0, y, w, 5); c.fillStyle = 'rgba(40,70,130,.75)'; c.fillRect(0, y + 8, w, 3) }
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(.25, 'rgba(110,100,78,0)'); g.addColorStop(.5, 'rgba(110,100,78,.4)'); g.addColorStop(.75, 'rgba(110,100,78,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(80,70,52,' + (.06 + r() * .1) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 6 + r() * 20, 5 + r() * 16, r() * 3, 0, 6.3); c.fill() }
      speckle(c, box, r, 200, ['#8a8470'], 2, .25)
    })
    // Green glass of beer bottles with a paper label band.
    into('bottle', (w, h, box) => { c.fillStyle = '#2f4a2a'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(170,200,150,.25)'; c.fillRect(w * .2, 0, 8, h); c.fillStyle = '#c9c2a4'; c.fillRect(0, h * .45, w, h * .3); c.fillStyle = '#9c2a1c'; c.fillRect(0, h * .52, w, h * .1); speckle(c, box, r, 200, ['#1a2a18', '#8a8468'], 3, .3) })
  }
  const map = canvasMap(1024, 1024, draw, true)
  withBrush(map, () => draw((map.image as HTMLCanvasElement).getContext('2d')!))
  // How shiny each picture is: lenses, the plate and vinyl catch the light; wood, cloth and paper do not.
  const shine = grey(256, 256, c => {
    c.fillStyle = 'rgb(0,220,0)'; c.fillRect(0, 0, 256, 256)
    const set = (names: CellName[], rough: number) => { c.fillStyle = 'rgb(0,' + Math.round(rough * 255) + ',0)'; for (const n of names) { const [x, y, w, h] = cells[n]; c.fillRect(x / 4, y / 4, w / 4, h / 4) } }
    set(['lamp', 'tail', 'amber', 'reflector', 'mirror', 'speedo', 'bottle'], .16)
    set(['plate', 'seat', 'transfer', 'badge', 'white', 'wing', 'seventy', 'tin'], .45)
    set(['saddle', 'strap', 'cape', 'grease'], .6)
  })
  return std('bikes-pictures', map, 1, 0, { roughnessMap: shine, side: T.DoubleSide, alphaTest: .5 })
}

// Built once and shared by the three machines.
const make = () => ({ enamel: enamel(), chrome: chrome(), alloy: alloy(), rubber: rubber(), paint: paint(), pictures: sheetOfPictures() })
let made: ReturnType<typeof make> | null = null
export const bikeSkins = () => made ??= make()
export type BikeSkins = ReturnType<typeof make>
