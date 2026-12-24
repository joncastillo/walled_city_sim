import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetReflection } from '../../../../../../materials/shop-reflection'
import { seeded } from './canvas-lorry-kit'

// Painted pictures for the estate railing: hot-dip galvanised tube for rails and posts, and one sheet of small
// pictures for the bills, the placard, the mortar at each foot and the chain. All are drawn in code.
// The bills' wording and every telephone number are invented.
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
type C = CanvasRenderingContext2D
type Rect = [number, number, number, number]

// The frosted, crystalline face of galvanised steel a few years old: dull grey spangle, white bloom, dirt.
function spangle(c: C, r: () => number, x: number, y: number, w: number, h: number, count: number) {
  c.fillStyle = '#8f9596'; c.fillRect(x, y, w, h)
  for (let i = 0; i < count; i++) {
    const px = x + r() * w, py = y + r() * h, s = 3 + r() * 9, tone = 128 + Math.floor(r() * 44)
    c.fillStyle = `rgba(${tone},${tone + 5},${tone + 7},.5)`
    c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 4; k++) c.lineTo(px + (r() - .5) * s * 2, py + (r() - .5) * s); c.closePath(); c.fill()
  }
  for (let i = 0; i < count / 6; i++) { const px = x + r() * w, py = y + r() * h, s = 4 + r() * 14, g = c.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, r() < .6 ? 'rgba(226,230,228,.28)' : 'rgba(60,58,52,.2)'); g.addColorStop(1, 'rgba(200,200,200,0)'); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2) }
}
// Rust coming through the zinc at a weld or a scrape.
function rust(c: C, r: () => number, x: number, y: number, spread: number, n: number) {
  for (let i = 0; i < n; i++) { const px = x + (r() - .5) * spread, py = y + (r() - .5) * spread, s = 1 + r() * r() * 7, g = c.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, r() < .5 ? 'rgba(104,54,26,.85)' : 'rgba(132,72,30,.7)'); g.addColorStop(1, 'rgba(120,64,28,0)'); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2) }
}

// Rails: two metres of tube to the width, in two rows. The upper row is sound; the lower is the length a lorry
// scraped along, with bare bright steel, rust and the blue paint it left behind.
function rails(c: C) {
  const W = 1024, H = 256, r = seeded(310)
  for (const row of [0, 1]) {
    const y0 = row * 128
    c.save(); c.beginPath(); c.rect(0, y0, W, 128); c.clip()
    spangle(c, r, 0, y0, W, 128, 1500)
    // Scratches along the tube and the dark of hands and exhaust.
    for (let i = 0; i < 60; i++) { c.strokeStyle = r() < .5 ? 'rgba(220,224,222,.3)' : 'rgba(50,48,44,.25)'; c.lineWidth = 1; const x = r() * W, y = y0 + r() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 60, y + (r() - .5) * 3); c.stroke() }
    for (let i = 0; i < 14; i++) rust(c, r, r() * W, y0 + r() * 128, 16, 6)
    // Soot and hand grease in long soft bands, bird lime, and the pale bloom of zinc going white.
    for (let i = 0; i < 26; i++) { const x = r() * W, y = y0 + r() * 128, w = 40 + r() * 160, g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, i % 3 ? 'rgba(52,50,46,.22)' : 'rgba(228,232,230,.2)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.save(); c.translate(0, y); c.scale(1, .25); c.translate(0, -y); c.fillStyle = g; c.fillRect(x - w, y - w, w * 2, w * 2); c.restore() }
    for (let i = 0; i < 5; i++) { const x = r() * W, y = y0 + r() * 128; c.fillStyle = 'rgba(232,232,224,.8)'; c.beginPath(); c.ellipse(x, y, 3 + r() * 5, 2 + r() * 3, r(), 0, 7); c.fill(); c.fillRect(x - 1, y, 2, 8 + r() * 14) }
    if (row) {
      for (let i = 0; i < 46; i++) { const x = 250 + r() * 520, y = y0 + 20 + r() * 88, long = 30 + r() * 160; c.strokeStyle = ['rgba(206,210,208,.75)', 'rgba(96,50,24,.7)', 'rgba(38,66,120,.75)'][i % 3]; c.lineWidth = 1 + r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + (r() - .5) * 6); c.stroke() }
      for (let i = 0; i < 16; i++) rust(c, r, 300 + r() * 420, y0 + 20 + r() * 88, 30, 6)
    }
    c.restore()
  }
}
// A post from the ground (bottom of the picture) to the top rail: road splash and rust at the foot, runs below
// the two joints, bloom where rain stands.
function post(c: C) {
  const W = 128, H = 512, r = seeded(320)
  spangle(c, r, 0, 0, W, H, 700)
  for (const at of [.02, .49]) for (let i = 0; i < 16; i++) { const x = r() * W, y = at * H, long = 30 + r() * 120, g = c.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, i % 3 ? 'rgba(60,56,48,.3)' : 'rgba(122,66,30,.4)'); g.addColorStop(1, 'rgba(60,56,48,0)'); c.fillStyle = g; c.fillRect(x, y, 1 + r() * 4, long) }
  rust(c, r, 64, .49 * H, 120, 14); rust(c, r, 64, .03 * H, 120, 10)
  for (let i = 0; i < 10; i++) { const x = r() * W, y = r() * H * .8, w = 20 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, w); g.addColorStop(0, i % 2 ? 'rgba(52,50,46,.25)' : 'rgba(228,232,230,.22)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = g; c.fillRect(x - w, y - w, w * 2, w * 2) }
  const foot = c.createLinearGradient(0, H, 0, H * .78); foot.addColorStop(0, 'rgba(74,58,40,.9)'); foot.addColorStop(.25, 'rgba(84,70,52,.5)'); foot.addColorStop(1, 'rgba(84,70,52,0)')
  c.fillStyle = foot; c.fillRect(0, H * .78, W, H * .22)
  for (let i = 0; i < 30; i++) rust(c, r, r() * W, H - r() * r() * 50, 8, 3)
  for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(70,60,46,.3)'; c.fillRect(r() * W, H - r() * r() * 110, 1 + r() * 2, 1 + r() * 2) }
}

// The sheet of small pictures, 512 square. Paper is cut out of clear ground, so bills keep torn edges.
export const cells = {
  drain: [0, 0, 120, 204] as Rect, mover: [124, 0, 120, 204] as Rect, let: [248, 0, 120, 204] as Rect, scrap: [372, 0, 120, 204] as Rect,
  placard: [0, 210, 300, 216] as Rect, mortar: [304, 210, 204, 204] as Rect, brass: [2, 432, 60, 60] as Rect, steel: [66, 432, 60, 60] as Rect, rag: [130, 432, 200, 76] as Rect, card: [336, 432, 100, 72] as Rect,
}
export const cell = (name: keyof typeof cells, inset = 1) => { const [x, y, w, h] = cells[name]; return [(x + inset) / 512, 1 - (y + h - inset) / 512, (x + w - inset) / 512, 1 - (y + inset) / 512] }
// A sheet of paper with a ragged outline, weathered: fills the cell and leaves the torn parts clear.
function paper(c: C, r: () => number, [x, y, w, h]: Rect, ink: string, torn: number) {
  c.fillStyle = ink; c.beginPath()
  const edge = (t: number) => 2 + r() * torn * (t > .7 ? 3 : 1)
  for (let i = 0; i <= 12; i++) c.lineTo(x + w * i / 12, y + edge(0))
  for (let i = 0; i <= 16; i++) c.lineTo(x + w - edge(0), y + h * i / 16)
  for (let i = 12; i >= 0; i--) c.lineTo(x + w * i / 12, y + h - edge(1))
  for (let i = 16; i >= 0; i--) c.lineTo(x + edge(0), y + h * i / 16)
  c.closePath(); c.fill()
  c.save(); c.clip()
  for (let i = 0; i < 70; i++) { c.fillStyle = r() < .5 ? 'rgba(120,104,76,.12)' : 'rgba(255,255,250,.14)'; c.fillRect(x + r() * w, y + r() * h, 2 + r() * 14, 1 + r() * 5) }
  const sun = c.createLinearGradient(0, y, 0, y + h); sun.addColorStop(0, 'rgba(255,250,230,.2)'); sun.addColorStop(1, 'rgba(96,80,56,.3)'); c.fillStyle = sun; c.fillRect(x, y, w, h)
}
// Characters brushed one under another.
function column(c: C, text: string, x: number, y: number, size: number, ink: string, pitch = 1.08) {
  c.fillStyle = ink; c.font = `700 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'
  ;[...text].forEach((ch, i) => c.fillText(ch, x, y + i * size * pitch))
}
function sheet(c: C) {
  const r = seeded(330)
  c.clearRect(0, 0, 512, 512)
  // Three slips of the kind pasted on anything that stands still: a drain man, a removal man, a room to let.
  { const [x, y] = cells.drain; paper(c, r, cells.drain, '#dcd8c8', 5); column(c, '\u{901a}\u{6e20}', x + 60, y + 44, 56, '#a3241b'); c.font = '700 20px Arial, sans-serif'; c.fillStyle = '#1d1d1d'; c.fillText('3-817264', x + 60, y + 150); column(c, '\u{5373}\u{5230}', x + 60, y + 174, 17, '#1d1d1d', 0); c.restore() }
  { const [x, y] = cells.mover; paper(c, r, cells.mover, '#d9a9a4', 7); column(c, '\u{642c}\u{5c4b}', x + 60, y + 44, 56, '#1d1d1d'); c.font = '700 20px Arial, sans-serif'; c.fillText('3-204591', x + 60, y + 152); c.font = `700 17px ${FONT}`; c.fillText('\u{5e73}\u{5feb}\u{59a5}', x + 60, y + 178); c.restore() }
  { const [x, y] = cells.let; paper(c, r, cells.let, '#d8c66a', 9); column(c, '\u{62db}\u{79df}', x + 60, y + 40, 52, '#1d1d1d'); c.font = `700 17px ${FONT}`; c.fillText('\u{677f}\u{9593}\u{623f}', x + 60, y + 138); c.font = '700 20px Arial, sans-serif'; c.fillText('3-296018', x + 60, y + 166); c.restore() }
  // What is left of older bills: tatters and the grey of dried paste.
  { const [x, y, w, h] = cells.scrap
    for (let i = 0; i < 14; i++) { const px = x + 8 + r() * (w - 40), py = y + 8 + r() * (h - 40); c.fillStyle = ['#cfcabb', '#bfb9a6', '#c9a8a2', '#a9a595'][i % 4]; c.beginPath(); for (let k = 0; k < 7; k++) c.lineTo(px + r() * 34, py + r() * 28); c.closePath(); c.fill() }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(40,40,40,.5)'; c.fillRect(x + 8 + r() * (w - 20), y + 8 + r() * (h - 20), 2 + r() * 6, 1 + r() * 2) } }
  // A cardboard placard: a flat to let, brushed in black with a red heading.
  { const [x, y, w, h] = cells.placard
    c.fillStyle = '#a08e6c'; c.fillRect(x, y, w, h)
    for (let i = 0; i < h; i += 5) { c.fillStyle = 'rgba(70,50,24,.12)'; c.fillRect(x, y + i, w, 1) }
    for (let i = 0; i < 40; i++) { const px = x + r() * w, py = y + r() * h, s = 8 + r() * 30, g = c.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(80,60,34,.2)'); g.addColorStop(1, 'rgba(80,60,34,0)'); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2) }
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#9c2118'; c.font = `700 84px ${FONT}`; c.fillText('\u{5409}\u{5c4b}\u{51fa}\u{79df}', x + w / 2, y + 62, w - 24)
    c.fillStyle = '#1b1b1b'; c.font = `700 40px ${FONT}`; c.fillText('\u{4e09}\u{6a13}\u{4e00}\u{5ef3}\u{4e00}\u{623f}', x + w / 2, y + 132, w - 30)
    c.font = '700 36px Arial, sans-serif'; c.fillText('3-825507', x + w / 2, y + 182)
    // Rain has run the ink and buckled the lower edge.
    for (let i = 0; i < 26; i++) { const px = x + r() * w, py = y + 60 + r() * 100, g = c.createLinearGradient(0, py, 0, py + 50); g.addColorStop(0, 'rgba(30,26,22,.22)'); g.addColorStop(1, 'rgba(30,26,22,0)'); c.fillStyle = g; c.fillRect(px, py, 1 + r() * 3, 50) }
    const damp = c.createLinearGradient(0, y + h * .7, 0, y + h); damp.addColorStop(0, 'rgba(70,52,30,0)'); damp.addColorStop(1, 'rgba(70,52,30,.5)'); c.fillStyle = damp; c.fillRect(x, y, w, h) }
  // The patch of cement a post is set in, with the rust ring round the tube and a crack or two.
  { const [x, y, w, h] = cells.mortar
    c.fillStyle = '#8c887c'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(60,58,52,.25)', 'rgba(200,196,184,.22)', 'rgba(110,100,84,.25)'][i % 3]; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 3) }
    const ring = c.createRadialGradient(x + w / 2, y + h / 2, w * .1, x + w / 2, y + h / 2, w * .36); ring.addColorStop(0, 'rgba(110,58,26,.85)'); ring.addColorStop(.4, 'rgba(120,70,36,.4)'); ring.addColorStop(1, 'rgba(120,70,36,0)'); c.fillStyle = ring; c.fillRect(x, y, w, h)
    c.strokeStyle = 'rgba(30,28,24,.7)'; c.lineWidth = 1.5
    for (let i = 0; i < 3; i++) { let px = x + w / 2, py = y + h / 2; const a = r() * 6.28; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 8; k++) { px += Math.cos(a + (r() - .5)) * 16; py += Math.sin(a + (r() - .5)) * 16; c.lineTo(px, py) } c.stroke() }
    const dirt = c.createRadialGradient(x + w / 2, y + h / 2, w * .3, x + w / 2, y + h / 2, w * .72); dirt.addColorStop(0, 'rgba(50,46,40,0)'); dirt.addColorStop(1, 'rgba(50,46,40,.6)'); c.fillStyle = dirt; c.fillRect(x, y, w, h) }
  // The back of the placard: bare board with the maker's print showing through.
  { const [x, y, w, h] = cells.card; c.fillStyle = '#9c7f54'; c.fillRect(x - 2, y - 2, w + 4, h + 4); for (let i = 0; i < h; i += 4) { c.fillStyle = 'rgba(70,50,24,.14)'; c.fillRect(x, y + i, w, 1) } for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(60,44,24,.2)'; c.fillRect(x + r() * w, y + r() * h, 6 + r() * 20, 3 + r() * 8) } }
  // Brass of the padlock, dark oily chain steel, and a faded checked rag.
  { const [x, y, w, h] = cells.brass; c.fillStyle = '#a8873c'; c.fillRect(x - 2, y - 2, w + 4, h + 4); for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? 'rgba(60,44,16,.3)' : 'rgba(240,220,150,.25)'; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 5, 1) } }
  { const [x, y, w, h] = cells.steel; c.fillStyle = '#4a4844'; c.fillRect(x - 2, y - 2, w + 4, h + 4); for (let i = 0; i < 120; i++) { c.fillStyle = ['rgba(110,60,28,.5)', 'rgba(160,160,156,.35)', 'rgba(20,20,20,.4)'][i % 3]; c.fillRect(x + r() * w, y + r() * h, 1 + r() * 3, 1 + r() * 3) } }
  { const [x, y, w, h] = cells.rag; c.fillStyle = '#b9b3a2'; c.fillRect(x - 2, y - 2, w + 4, h + 4)
    for (let i = 0; i < w; i += 14) { c.fillStyle = 'rgba(70,96,128,.4)'; c.fillRect(x + i, y, 5, h) }
    for (let i = 0; i < h; i += 14) { c.fillStyle = 'rgba(70,96,128,.4)'; c.fillRect(x, y + i, w, 5) }
    for (let i = 0; i < 30; i++) { const px = x + r() * w, py = y + r() * h, s = 6 + r() * 20, g = c.createRadialGradient(px, py, 0, px, py, s); g.addColorStop(0, 'rgba(60,50,36,.3)'); g.addColorStop(1, 'rgba(60,50,36,0)'); c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2) } }
}

// The brush font may arrive after the first paint: lettered pictures are painted again when it does.
function lettered(w: number, h: number, draw: (c: C) => void) {
  const map = canvasMap(w, h, draw, true)
  void document.fonts.load('700 40px "SignBrushEstate"', '\u{79df}').then(() => { const surface = map.image as HTMLCanvasElement, c = surface.getContext?.('2d'); if (c && surface.width === w) { draw(c); map.needsUpdate = true } }).catch(() => {})
  return map
}

let made: ReturnType<typeof make> | undefined
const make = () => {
  const zinc = (name: string, map: T.Texture) => { map.anisotropy = 8; return new T.MeshStandardMaterial({ name, map, roughness: .5, metalness: .55, envMap: streetReflection(), envMapIntensity: .7 }) }
  return {
    rail: zinc('estate-railing-rail', canvasMap(1024, 256, rails)), post: zinc('estate-railing-post', canvasMap(128, 512, post)),
    sheet: new T.MeshStandardMaterial({ name: 'estate-railing-sheet', map: lettered(512, 512, sheet), roughness: .9, alphaTest: .5, side: T.DoubleSide }),
  }
}
export const railingSkins = () => made ??= make()
