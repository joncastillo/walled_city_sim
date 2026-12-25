import * as T from 'three'
import boardPicture from '../assets/lot-9/board.webp?url'
import { FONT, blot, painted, random, runs, speckle, type Rect } from './lot-9-kit'
import { penScript } from './lot-9-script'

// The painted materials of the corner building. Light, tintable grounds (render, metal, wood, cloth) are coloured per
// part by vertex colour; the atlases (stains, signs, cloth) are cut into rectangles named below, in pixels.
type C = CanvasRenderingContext2D

// Cement render, repeating every 2.4 m: mottled, patched, crazed with hairline cracks and pitted.
function render(c: C, w: number, h: number) {
  const r = random(901)
  c.fillStyle = '#d3cfc3'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 70; i++) blot(c, w, h, r() * w, r() * h, 30 + r() * 110, r() < .5 ? 'rgba(92,84,68,.055)' : 'rgba(250,246,232,.055)')
  for (let i = 0; i < 9; i++) blot(c, w, h, r() * w, r() * h, 40 + r() * 60, 'rgba(70,78,60,.06)')
  speckle(c, 0, 0, w, h, r, 9000, ['rgba(60,54,44,.10)', 'rgba(255,252,240,.10)', 'rgba(40,36,30,.07)'], 2)
  speckle(c, 0, 0, w, h, r, 500, ['rgba(34,30,24,.35)'], 1)
  c.lineWidth = 1
  for (let i = 0; i < 16; i++) {
    let x = r() * w, y = r() * h
    c.strokeStyle = 'rgba(48,42,34,' + (.18 + r() * .25) + ')'
    c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 14; k++) { x += (r() - .5) * 26; y += 6 + r() * 16; c.lineTo(x, y) }
    c.stroke()
  }
}

// Painted steel: brush marks, chips down to rust, and rust blooming at the chips.
function metal(c: C, w: number, h: number) {
  const r = random(377)
  c.fillStyle = '#dcdad2'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.07)' : 'rgba(40,40,36,.07)'; c.fillRect(0, r() * h, w, 1 + r() * 2) }
  for (let i = 0; i < 14; i++) blot(c, w, h, r() * w, r() * h, 3 + r() * 9, 'rgba(120,62,26,.45)')
  for (let i = 0; i < 10; i++) { const x = r() * w, y = r() * h; c.fillStyle = 'rgba(110,58,26,.16)'; c.fillRect(x, y, 1 + r() * 3, 20 + r() * 60) }
  speckle(c, 0, 0, w, h, r, 500, ['rgba(96,48,22,.3)', 'rgba(60,34,20,.25)', 'rgba(255,255,255,.12)'], 2)
}

// Sawn wood or bamboo: long grain along the texture's width.
function wood(c: C, w: number, h: number) {
  const r = random(51)
  c.fillStyle = '#d8cfbd'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 160; i++) { c.fillStyle = r() < .6 ? 'rgba(70,50,30,.10)' : 'rgba(255,245,225,.10)'; c.fillRect(0, r() * h, w, 1 + r() * 2.5) }
  for (let i = 0; i < 8; i++) blot(c, w, h, r() * w, r() * h, 6 + r() * 12, 'rgba(60,40,24,.3)')
  speckle(c, 0, 0, w, h, r, 500, ['rgba(40,30,20,.15)'], 2)
}

// Window glass seen from the street: dark, with dust and a faint reflection of sky toward the top.
function glassDirt(c: C, w: number, h: number) {
  const r = random(8)
  const sky = c.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#5d6a70'); sky.addColorStop(.5, '#2c3438'); sky.addColorStop(1, '#1c2123')
  c.fillStyle = sky; c.fillRect(0, 0, w, h)
  speckle(c, 0, 0, w, h, r, 900, ['rgba(190,186,170,.08)', 'rgba(10,10,10,.12)'], 3)
  runs(c, 0, 0, w, h, r, 30, '200,196,180', .12)
}

// Stains, laid over walls as thin see-through panels. Each cell fades out at its edges so no rectangle shows.
export const stain = {
  streaks: [0, 0, 256, 512] as Rect, streaksB: [256, 0, 256, 512] as Rect, rust: [512, 0, 256, 512] as Rect, lime: [768, 0, 256, 512] as Rect,
  foot: [0, 512, 512, 256] as Rect, damp: [512, 512, 256, 256] as Rect, patch: [768, 512, 256, 256] as Rect,
  soot: [0, 768, 512, 256] as Rect, moss: [512, 768, 512, 128] as Rect, shadow: [512, 896, 256, 128] as Rect,
}
function stains(c: C) {
  const r = random(4411)
  // Fade a cell to nothing at chosen edges: left and right always, top and bottom on request.
  const soften = ([x, y, w, h]: Rect, top: boolean, bottom: boolean, sides = true) => {
    c.save(); c.globalCompositeOperation = 'destination-out'
    const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g; c.fillRect(rx, ry, rw, rh)
    }
    const m = w * .14, n = h * .2
    if (sides) { edge(x, 0, x + m, 0, x, y, m, h); edge(x + w, 0, x + w - m, 0, x + w - m, y, m, h) }
    if (top) edge(0, y, 0, y + n, x, y, w, n)
    if (bottom) edge(0, y + h, 0, y + h - n, x, y + h - n, w, n)
    c.restore()
  }
  const cell = (rect: Rect, draw: (x: number, y: number, w: number, h: number) => void, top: boolean, bottom: boolean, sides = true) => {
    c.save(); c.beginPath(); c.rect(...rect); c.clip(); draw(...rect); c.restore(); soften(rect, top, bottom, sides)
  }
  cell(stain.streaks, (x, y, w, h) => { runs(c, x, y, w, h, r, 60, '38,34,28', .55); runs(c, x, y, w, h * .5, r, 30, '30,36,26', .4) }, false, true)
  cell(stain.streaksB, (x, y, w, h) => { runs(c, x, y, w, h, r, 26, '30,28,24', .7); runs(c, x, y, w, h, r, 20, '70,62,48', .35) }, false, true)
  cell(stain.rust, (x, y, w, h) => { runs(c, x, y, w, h, r, 34, '128,62,24', .75); runs(c, x, y, w, h * .4, r, 20, '84,40,18', .6) }, false, true)
  cell(stain.lime, (x, y, w, h) => { runs(c, x, y, w, h, r, 30, '232,228,212', .55); runs(c, x, y, w, h * .6, r, 16, '40,48,34', .4) }, false, true)
  cell(stain.foot, (x, y, w, h) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(40,34,26,0)'); g.addColorStop(.55, 'rgba(40,34,26,.35)'); g.addColorStop(1, 'rgba(26,22,18,.85)')
    c.fillStyle = g; c.fillRect(x, y, w, h)
    for (let i = 0; i < 500; i++) { const up = r() * r(); c.fillStyle = 'rgba(30,26,20,' + (.5 * (1 - up)).toFixed(2) + ')'; c.fillRect(x + r() * w, y + h - up * h * .9, 1 + r() * 4, 1 + r() * 5) }
    for (let i = 0; i < 12; i++) blot(c, 0, 0, x + r() * w, y + h * (.7 + r() * .3), 20 + r() * 40, 'rgba(34,42,26,.4)', false)
  }, false, false, false)
  cell(stain.damp, (x, y, w, h) => {
    for (let i = 0; i < 30; i++) { const a = r() * 7, far = r() * .2; blot(c, 0, 0, x + w * (.5 + Math.cos(a) * far), y + h * (.5 + Math.sin(a) * far), 25 + r() * 45, r() < .6 ? 'rgba(44,44,34,.13)' : 'rgba(30,44,28,.12)', false) }
  }, true, true)
  cell(stain.patch, (x, y, w, h) => {
    c.fillStyle = 'rgba(176,170,156,.9)'; c.beginPath()
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, rad = (.3 + r() * .08); c.lineTo(x + w / 2 + Math.cos(a) * w * rad * (Math.abs(Math.cos(a)) + .6) * .78, y + h / 2 + Math.sin(a) * h * rad * (Math.abs(Math.sin(a)) + .6) * .78) }
    c.fill()
    speckle(c, x + w * .2, y + h * .2, w * .6, h * .6, r, 500, ['rgba(90,84,72,.2)', 'rgba(230,226,214,.2)'], 3)
  }, true, true)
  cell(stain.soot, (x, y, w, h) => {
    const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(22,20,18,.8)'); g.addColorStop(.5, 'rgba(30,26,22,.3)'); g.addColorStop(1, 'rgba(30,26,22,0)')
    c.fillStyle = g; c.fillRect(x, y, w, h); runs(c, x, y, w, h, r, 40, '24,22,18', .4)
  }, false, false)
  // The dark under a thing standing on the ground.
  cell(stain.shadow, (x, y, w, h) => {
    c.save(); c.translate(x + w / 2, y + h / 2); c.scale(w / 2, h / 2)
    const g = c.createRadialGradient(0, 0, .25, 0, 0, .98); g.addColorStop(0, 'rgba(10,9,8,.82)'); g.addColorStop(.6, 'rgba(10,9,8,.6)'); g.addColorStop(1, 'rgba(10,9,8,0)')
    c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
  }, false, false, false)
  cell(stain.moss, (x, y, w, h) => {
    for (let i = 0; i < 90; i++) blot(c, 0, 0, x + r() * w, y + h * (.35 + r() * r() * .6), 8 + r() * 30, r() < .5 ? 'rgba(42,60,30,.4)' : 'rgba(20,24,16,.4)', false)
    runs(c, x, y + h * .4, w, h * .6, r, 30, '26,34,20', .5)
  }, true, true)
}

// Lettered surfaces. The shop name and the wording of the small plates are invented; the drink board is the one seen
// in the junction photograph (scene database P03), whose second panel cannot be read.
export const sign = {
  drink: [0, 0, 640, 228] as Rect, name: [640, 0, 384, 228] as Rect, coolerFront: [0, 228, 400, 300] as Rect, coolerSide: [400, 228, 224, 300] as Rect,
  cards: [0, 1, 2, 3].map(i => [624 + i * 100, 228, 100, 150] as Rect), crateRed: [0, 528, 256, 128] as Rect, crateYellow: [256, 528, 256, 128] as Rect,
  carton: [512, 528, 256, 192] as Rect, relic: [768, 528, 256, 256] as Rect, plateIce: [0, 660, 256, 170] as Rect, plateSmoke: [0, 832, 256, 190] as Rect,
  packets: [256, 660, 256, 364] as Rect, bills: [512, 722, 256, 302] as Rect, label: [768, 786, 128, 128] as Rect, plain: [900, 790, 100, 100] as Rect,
  paperStack: [768, 916, 256, 108] as Rect, tube: [624, 380, 400, 40] as Rect, calendar: [624, 424, 200, 100] as Rect,
}
const RED = '#b3231b', CREAM = '#f4f0e4'
// The drinks company's flowing name, as a sign painter wrote it: see ./lot-9-script.ts. px is the old type size.
function script(c: C, text: string, x: number, y: number, px: number, fit = 1e9) {
  penScript(c, text, x, y, px / 2.5, fit, text.length > 5)
}
function words(c: C, text: string, x: number, y: number, px: number, ink: string, gap = 1.06, down = false) {
  c.fillStyle = ink; c.font = '700 ' + px + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'
  const n = [...text]
  n.forEach((ch, i) => c.fillText(ch, x + (down ? 0 : (i - (n.length - 1) / 2) * px * gap), y + (down ? (i - (n.length - 1) / 2) * px * gap : 0)))
}
// The two enamelled boards over the shop front are a picture file, ../assets/lot-9/board.webp: printed lettering and
// a company's mark are work for a painted picture (docs-project/scene-workflow.md, "Choose the surface"). The file in
// the repo is the flat guide saved by board-guide.mjs beside it, until the owner's PC repaints it. It lies over the
// top strip of the sign sheet (both boards side by side); the code below still paints the same boards first, so the
// sheet is whole while the picture loads.
const BOARDS: Rect = [0, 0, 1024, 228]
let boards: HTMLImageElement | undefined
function layBoards(c: C) { if (boards) c.drawImage(boards, BOARDS[0], BOARDS[1], BOARDS[2], BOARDS[3]) }

function signs(c: C) {
  const r = random(77)
  c.fillStyle = '#7d766a'; c.fillRect(0, 0, 1024, 1024)
  const enamel = ([x, y, w, h]: Rect, ground: string, line = CREAM) => {
    c.fillStyle = ground; c.fillRect(x, y, w, h)
    const sun = c.createLinearGradient(0, y, 0, y + h); sun.addColorStop(0, 'rgba(255,220,190,.16)'); sun.addColorStop(1, 'rgba(30,10,8,.18)')
    c.fillStyle = sun; c.fillRect(x, y, w, h)
    c.strokeStyle = line; c.lineWidth = 5; c.strokeRect(x + 11, y + 11, w - 22, h - 22)
  }
  // Age for a printed sheet: chips, rust at the fixings and edges, runs of dirt from the top.
  const age = ([x, y, w, h]: Rect, much = 1) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    runs(c, x, y, w, h, r, 22 * much, '50,36,26', .28)
    runs(c, x, y, w, h * .5, r, 8 * much, '120,60,24', .5)
    for (let i = 0; i < 14 * much; i++) { const e = r() < .5; blot(c, 0, 0, x + (e ? (r() < .5 ? 0 : w) : r() * w), y + (e ? r() * h : (r() < .5 ? 0 : h)), 5 + r() * 16, 'rgba(96,50,24,.7)', false) }
    speckle(c, x, y, w, h, r, 300 * much, ['rgba(40,30,22,.16)', 'rgba(255,255,255,.08)'], 3)
    c.restore()
  }
  enamel(sign.drink, RED); c.fillStyle = CREAM; script(c, 'Coca-Cola', 320, 104, 132, 540); age(sign.drink)
  // Invented shop name, right to left as boards of the time read: Cheung Hing Store.
  enamel(sign.name, RED); words(c, '\u{591a}\u{58eb}\u{8208}\u{7965}', 832, 114, 84, CREAM, 1.02); age(sign.name)
  // The chest cooler: red enamel, the drink's name, a cream band, rust creeping up from the foot.
  for (const rect of [sign.coolerFront, sign.coolerSide]) {
    const [x, y, w, h] = rect
    c.fillStyle = '#a81f18'; c.fillRect(x, y, w, h)
    c.fillStyle = CREAM; c.fillRect(x, y + h * .74, w, h * .05)
    if (rect === sign.coolerFront) { c.fillStyle = CREAM; script(c, 'Coca-Cola', x + w / 2, y + h * .36, 78, w - 70); words(c, '\u{6c7d}\u{6c34}\u{96ea}\u{7cd5}', x + w / 2, y + h * .9, 30, CREAM, 1.5) }
    else { c.fillStyle = CREAM; c.beginPath(); c.arc(x + w / 2, y + h * .4, 62, 0, 7); c.fill(); c.fillStyle = '#a81f18'; script(c, 'Coke', x + w / 2, y + h * .4, 50) }
    const gloss = c.createLinearGradient(0, y, 0, y + h); gloss.addColorStop(0, 'rgba(255,255,255,.16)'); gloss.addColorStop(.3, 'rgba(255,255,255,0)'); gloss.addColorStop(1, 'rgba(20,6,4,.4)')
    c.fillStyle = gloss; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 26; i++) blot(c, 0, 0, x + r() * w, y + h * (.86 + r() * .14), 6 + r() * 18, 'rgba(84,44,22,.8)', false)
    c.restore(); age(rect, .6)
  }
  // Hand-written price cards on yellow and pink paper (invented): soft drinks, ice, sweets, cigarettes.
  ;['\u{6c7d}\u{6c34}', '\u{96ea}\u{7cd5}', '\u{7cd6}\u{679c}', '\u{9999}\u{7159}'].forEach((text, i) => {
    const [x, y, w, h] = sign.cards[i]
    c.fillStyle = ['#e2b830', '#e8e0c8', '#e58f9a', '#e2b830'][i]; c.fillRect(x, y, w, h)
    words(c, text, x + w / 2, y + h * .42, 46, i === 1 ? '#a8201a' : '#221a14', 1.1, true)
    c.fillStyle = '#a8201a'; c.font = '700 22px sans-serif'; c.textAlign = 'center'; c.fillText(['$1.5', '$2', '$0.5', '$6'][i], x + w / 2, y + h - 14)
    speckle(c, x, y, w, h, r, 60, ['rgba(60,40,20,.15)'], 4)
  })
  // Bottle crates: red with the drink's name, yellow with a plain word for soft drinks.
  for (const [rect, ground, ink, text] of [[sign.crateRed, '#a3261d', CREAM, 'Coca-Cola'], [sign.crateYellow, '#c79a26', '#8a1c16', '']] as const) {
    const [x, y, w, h] = rect
    c.fillStyle = ground; c.fillRect(x, y, w, h)
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x, y + h * .46, w, 4)
    c.fillStyle = ink
    if (text) script(c, text, x + w / 2, y + h * .24, 40, w - 50); else words(c, '\u{6c7d}\u{6c34}', x + w / 2, y + h * .26, 40, ink, 1.6)
    speckle(c, x, y, w, h, r, 500, ['rgba(30,20,14,.2)', 'rgba(255,240,220,.12)'], 4)
    const dirt = c.createLinearGradient(0, y, 0, y + h); dirt.addColorStop(.5, 'rgba(40,30,20,0)'); dirt.addColorStop(1, 'rgba(40,30,20,.45)')
    c.fillStyle = dirt; c.fillRect(x, y, w, h)
  }
  // A used carton: brown board, packing tape, a stencilled mark.
  { const [x, y, w, h] = sign.carton
    c.fillStyle = '#a98a5c'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(70,50,28,.08)'; c.fillRect(x, y + r() * h, w, 1) }
    c.fillStyle = 'rgba(214,196,150,.7)'; c.fillRect(x, y + h * .44, w, h * .13)
    words(c, '\u{7f50}\u{982d}', x + w * .3, y + h * .24, 38, 'rgba(120,30,24,.8)', 1.2)
    c.fillStyle = 'rgba(40,40,60,.7)'; c.font = '700 20px sans-serif'; c.fillText('48 TINS', x + w * .72, y + h * .8)
    speckle(c, x, y, w, h, r, 300, ['rgba(50,36,20,.2)'], 5) }
  // What is left of an old sheet sign in the rusted frame: paint gone to rust, a ghost of two characters.
  { const [x, y, w, h] = sign.relic
    c.fillStyle = '#7a4a2c'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 80; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 10 + r() * 40, ['rgba(60,32,18,.5)', 'rgba(150,84,40,.4)', 'rgba(196,188,160,.35)'][i % 3], false)
    words(c, '\u{8208}\u{8a18}', x + w / 2, y + h / 2, 92, 'rgba(210,200,170,.28)', 1.15, true)
    runs(c, x, y, w, h, r, 40, '50,26,14', .6); speckle(c, x, y, w, h, r, 900, ['rgba(40,22,12,.4)', 'rgba(170,100,50,.3)'], 3) }
  // Two small tin plates (invented): ice cream, and cigarettes.
  enamel(sign.plateIce, '#e3c23a', '#a8201a'); words(c, '\u{96ea}\u{7cd5}', 128, 730, 74, '#a8201a', 1.2); words(c, '\u{6c7d}\u{6c34}\u{96ea}\u{7cd5}', 128, 800, 26, '#1e3f7a', 1.5); age(sign.plateIce, .7)
  enamel(sign.plateSmoke, '#1f4a3a'); words(c, '\u{9999}\u{7159}', 128, 905, 80, CREAM, 1.2); words(c, '\u{96dc}\u{8ca8}', 128, 985, 30, '#e3c23a', 2.2); age(sign.plateSmoke, .7)
  // A card of snack packets, as hung in strips from the canopy rail.
  { const [x, y, w, h] = sign.packets
    c.fillStyle = '#cfc7b0'; c.fillRect(x, y, w, h)
    for (let row = 0; row < 5; row++) for (let col = 0; col < 4; col++) {
      const px = x + 6 + col * 62, py = y + 8 + row * 71
      c.fillStyle = ['#b9231c', '#e0b62e', '#2f5d7a', '#4f7a43', '#d98a2b', '#e6dfc8'][(row * 3 + col * 5) % 6]; c.fillRect(px, py, 56, 64)
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(px + 6, py + 12, 44, 18)
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px, py + 58, 56, 6)
      const shine = c.createLinearGradient(px, 0, px + 56, 0); shine.addColorStop(0, 'rgba(255,255,255,0)'); shine.addColorStop(.3, 'rgba(255,255,255,.35)'); shine.addColorStop(.5, 'rgba(255,255,255,0)')
      c.fillStyle = shine; c.fillRect(px, py, 56, 64)
    } }
  // Bills pasted on a pier: red and white papers, torn, one over another.
  { const [x, y, w, h] = sign.bills
    c.fillStyle = '#b8b2a2'; c.fillRect(x, y, w, h)
    const sheets: [number, number, number, number, string, string, string][] = [[10, 12, 110, 150, '#e6dfcc', '#1c1814', '\u{5e73}\u{8ce3}'], [128, 30, 116, 96, '#c23a2e', '#f1e6c0', '\u{5927}\u{767c}'], [36, 172, 180, 110, '#ded6bf', '#8a1c16', '\u{4fee}\u{7406}']]
    for (const [sx, sy, sw, sh, ground, ink, text] of sheets) {
      c.fillStyle = ground; c.fillRect(x + sx, y + sy, sw, sh)
      c.fillStyle = ink; c.font = '700 ' + Math.min(sw / 2.4, sh * .6) + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x + sx + sw / 2, y + sy + sh * .4)
      for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(40,36,30,.5)'; c.fillRect(x + sx + 10, y + sy + sh * .72 + i * 7, sw - 20 - r() * 30, 2) }
      for (let i = 0; i < 5; i++) blot(c, 0, 0, x + sx + r() * sw, y + sy + (r() < .5 ? 0 : sh), 6 + r() * 14, 'rgba(184,178,162,.95)', false)
    }
    age(sign.bills, .8) }
  // A plain wrapper with one light band: tins, packets and boxes on the shelves take their colour from each instance.
  { const [x, y, w, h] = sign.label
    c.fillStyle = '#e9e6de'; c.fillRect(x, y, w, h)
    c.fillStyle = '#fffdf2'; c.fillRect(x, y + h * .3, w, h * .32)
    c.fillStyle = 'rgba(30,24,20,.6)'; for (let i = 0; i < 3; i++) c.fillRect(x + 14, y + h * .37 + i * 11, w - 28 - i * 16, 4)
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, y, w, 6); c.fillRect(x, y + h - 8, w, 8) }
  { const [x, y, w, h] = sign.plain; c.fillStyle = '#eeeeea'; c.fillRect(x - 6, y - 6, w + 12, h + 12); speckle(c, x - 6, y - 6, w + 12, h + 12, r, 200, ['rgba(60,50,40,.1)'], 3) }
  // The edge of a stack of newspapers.
  { const [x, y, w, h] = sign.paperStack
    c.fillStyle = '#d6d0bf'; c.fillRect(x, y, w, h)
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 3 ? 'rgba(60,56,48,.3)' : 'rgba(250,248,240,.5)'; c.fillRect(x, y + i * h / 40, w, 1) } }
  // A lit fluorescent tube, and a tear-off wall calendar.
  { const [x, y, w, h] = sign.tube; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#cfe0d8'); g.addColorStop(.5, '#ffffff'); g.addColorStop(1, '#cfe0d8'); c.fillStyle = g; c.fillRect(x, y, w, h) }
  { const [x, y, w, h] = sign.calendar
    c.fillStyle = '#b3231b'; c.fillRect(x, y, w, h); c.fillStyle = '#efe9d8'; c.fillRect(x + 50, y + 8, 100, 88)
    c.fillStyle = '#b3231b'; c.font = '700 60px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('14', x + 100, y + 56) }
  layBoards(c)
}

// Cloth: the canopy, the striped side sheet, and washing cut out by its own outline. Garments are painted pale and
// tinted per piece.
export const fabric = {
  canopy: [0, 0, 512, 256] as Rect, stripes: [512, 0, 512, 512] as Rect, shirt: [0, 256, 256, 256] as Rect, vest: [256, 256, 256, 256] as Rect,
  trousers: [0, 512, 256, 384] as Rect, towel: [256, 512, 256, 256] as Rect, sheet: [512, 512, 384, 384] as Rect, shorts: [256, 768, 256, 200] as Rect, tarp: [896, 512, 128, 384] as Rect,
  plants: [0, 1, 2].map(i => [512 + i * 128, 896, 128, 128] as Rect),
}
function cloth(c: C) {
  const r = random(613)
  c.clearRect(0, 0, 1024, 1024)
  const weave = ([x, y, w, h]: Rect) => {
    c.save(); c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < w; i += 2) { c.fillStyle = 'rgba(0,0,0,.035)'; c.fillRect(x + i, y, 1, h) }
    for (let i = 0; i < h; i += 2) { c.fillStyle = 'rgba(0,0,0,.035)'; c.fillRect(x, y + i, w, 1) }
    // Soft folds running down the cloth.
    for (let i = 0; i < 9; i++) { const fx = x + r() * w, g = c.createLinearGradient(fx - 14, 0, fx + 14, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.14)'); g.addColorStop(1, 'rgba(255,255,255,.1)'); c.fillStyle = g; c.fillRect(fx - 14, y, 28, h) }
    c.restore()
  }
  // Canopy: once white canvas, grey with soot, tide marks where water pooled, rust at the eyelets.
  { const [x, y, w, h] = fabric.canopy
    c.fillStyle = '#d9d5c8'; c.fillRect(x, y, w, h)
    runs(c, x, y, w, h, r, 70, '70,62,48', .3)
    for (let i = 0; i < 16; i++) blot(c, 0, 0, x + r() * w, y + r() * h, 20 + r() * 50, 'rgba(84,76,58,.16)', false)
    for (let i = 0; i < 9; i++) blot(c, 0, 0, x + 28 + i * 57, y + 10, 9, 'rgba(110,56,24,.6)', false)
    c.fillStyle = 'rgba(50,44,36,.3)'; c.fillRect(x, y + h - 26, w, 26); c.fillStyle = 'rgba(40,36,30,.35)'; c.fillRect(x, y + h - 30, w, 2)
    weave(fabric.canopy) }
  // Blue and white awning stripe, faded and dirty toward the foot.
  { const [x, y, w, h] = fabric.stripes
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#d7d9d4' : '#46669a'; c.fillRect(x + i * 32, y, 32, h) }
    const dirt = c.createLinearGradient(0, y, 0, y + h); dirt.addColorStop(0, 'rgba(255,240,220,.12)'); dirt.addColorStop(.6, 'rgba(60,52,40,.05)'); dirt.addColorStop(1, 'rgba(60,52,40,.5)')
    c.fillStyle = dirt; c.fillRect(x, y, w, h)
    runs(c, x, y, w, h, r, 40, '50,44,36', .25); speckle(c, x, y, w, h, r, 900, ['rgba(40,36,30,.12)'], 3); weave(fabric.stripes) }
  c.fillStyle = '#efede6'; c.strokeStyle = 'rgba(60,56,50,.5)'; c.lineWidth = 2
  const outline = (rect: Rect, points: [number, number][], detail?: (x: number, y: number, w: number, h: number) => void) => {
    const [x, y, w, h] = rect
    c.fillStyle = '#efede6'; c.beginPath(); points.forEach(([u, v], i) => i ? c.lineTo(x + u * w, y + v * h) : c.moveTo(x + u * w, y + v * h)); c.closePath(); c.fill()
    weave(rect)
    c.save(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = 'rgba(60,56,50,.45)'; c.lineWidth = 3; c.stroke(); detail?.(x, y, w, h)
    const hang = c.createLinearGradient(0, y, 0, y + h); hang.addColorStop(0, 'rgba(0,0,0,0)'); hang.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = hang; c.fillRect(x, y, w, h)
    c.restore()
  }
  // A shirt hung through its sleeves on a pole, a vest, trousers by the waist, a towel, a sheet, shorts.
  outline(fabric.shirt, [[.02, .06], [.36, .04], [.5, .1], [.64, .04], [.98, .06], [.98, .3], [.78, .32], [.77, .97], [.23, .97], [.22, .32], [.02, .3]], (x, y, w, h) => {
    c.strokeStyle = 'rgba(60,56,50,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w * .5, y + h * .1); c.lineTo(x + w * .5, y + h * .97); c.stroke()
    for (let i = 0; i < 5; i++) { c.fillStyle = 'rgba(70,66,60,.6)'; c.fillRect(x + w * .5 + 4, y + h * (.2 + i * .16), 4, 4) }
    c.strokeRect(x + w * .58, y + h * .3, w * .12, h * .12) })
  outline(fabric.vest, [[.26, .03], [.36, .03], [.42, .2], [.58, .2], [.64, .03], [.74, .03], [.78, .3], [.8, .97], [.2, .97], [.22, .3]])
  outline(fabric.trousers, [[.1, .02], [.9, .02], [.94, .98], [.56, .98], [.5, .3], [.44, .98], [.06, .98]], (x, y, w, h) => {
    c.strokeStyle = 'rgba(60,56,50,.4)'; c.lineWidth = 2; c.strokeRect(x + w * .1, y + h * .02, w * .8, h * .05) })
  outline(fabric.towel, [[.08, .02], [.92, .02], [.92, .98], [.08, .98]], (x, y, w, h) => {
    for (const v of [.12, .16, .84, .88]) { c.fillStyle = 'rgba(40,60,110,.35)'; c.fillRect(x, y + h * v, w, h * .02) } })
  outline(fabric.sheet, [[.02, .02], [.98, .02], [.98, .98], [.02, .98]], (x, y, w, h) => {
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(150,60,70,.25)'; c.beginPath(); c.arc(x + (i % 8 + .5) * w / 8, y + (Math.floor(i / 8) + .5) * h / 5, 9, 0, 7); c.fill() } })
  outline(fabric.shorts, [[.1, .03], [.9, .03], [.97, .97], [.55, .97], [.5, .5], [.45, .97], [.03, .97]])
  // Pot plants seen from the side, three kinds: leaves drawn one by one from the stem outward. Tinted green in use.
  fabric.plants.forEach(([x, y, w, h], kind) => {
    for (let i = 0; i < 46; i++) {
      const a = -Math.PI / 2 + (r() - .5) * (kind === 2 ? 1.2 : 2.6), far = (kind === 1 ? .2 : .1) * h + r() * h * .38, long = kind === 1 ? 26 : 12 + r() * 10, wide = kind === 1 ? 3 : 6 + r() * 3
      const lx = x + w / 2 + Math.cos(a) * far, ly = y + h - 6 + Math.sin(a) * far
      c.save(); c.translate(lx, ly); c.rotate(a + (r() - .5) * 1.4)
      c.fillStyle = ['#c9d6b0', '#a9bb90', '#dfe6c8', '#93a67c'][Math.floor(r() * 4)]
      c.beginPath(); c.ellipse(0, 0, long / 2, wide / 2, 0, 0, 7); c.fill()
      c.strokeStyle = 'rgba(60,70,40,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-long / 2, 0); c.lineTo(long / 2, 0); c.stroke(); c.restore()
    }
    c.strokeStyle = '#8f9a78'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2, y + h); c.lineTo(x + w / 2, y + h * .6); c.stroke()
  })
  // Tarpaulin of woven plastic for the roof shed's side: tinted where used.
  { const [x, y, w, h] = fabric.tarp
    c.fillStyle = '#e4e2dc'; c.fillRect(x, y, w, h)
    for (let i = 0; i < h; i += 4) { c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x, y + i, w, 1) }
    runs(c, x, y, w, h, r, 20, '50,44,36', .3) }
}

// One set of materials for the whole lot, made on first use.
// Fetch the boards' picture once and lay it on the sheet when it arrives.
function withBoards(m: T.MeshStandardMaterial) {
  const lay = () => { const sheet = m.map!.image as HTMLCanvasElement, c = sheet.getContext?.('2d'); if (c) { layBoards(c); m.map!.needsUpdate = true } }
  if (boards) lay()
  else { const picture = new Image(); picture.onload = () => { boards = picture; lay() }; picture.src = boardPicture }
  return m
}

export function paints() {
  const named = <M extends T.Material>(m: M, name: string) => { m.name = 'lot9-' + name; return m }
  const bottle = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .18, metalness: .1, transparent: true, opacity: .82 })
  return {
    render: named(painted(512, 512, render, { tile: 2.9, rough: .95, bump: .012 }), 'render'),
    metal: named(painted(256, 256, metal, { tile: .7, rough: .62, metal: .25 }), 'metal'),
    wood: named(painted(256, 256, wood, { tile: .8, rough: .85 }), 'wood'),
    glass: named(painted(128, 128, glassDirt, { tile: 1.1, rough: .16, metal: .35 }), 'glass'),
    stains: named(painted(1024, 1024, stains, { clear: true, rough: 1 }), 'stains'),
    signs: named(withBoards(painted(1024, 1024, signs, { lettered: true, rough: .55, metal: .05 })), 'signs'),
    cloth: named(painted(1024, 1024, cloth, { cut: true, both: true, rough: .95 }), 'cloth'),
    bottle: named(bottle, 'bottle'),
  }
}
export type Paints = ReturnType<typeof paints>
