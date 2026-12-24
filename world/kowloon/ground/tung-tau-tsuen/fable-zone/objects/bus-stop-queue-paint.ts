import * as T from 'three'
import type { Rect } from './lot-5-kit'
import { BRUSH, brush, chips, letteredMap, mottle, runs, specks, type Ctx } from './lot-5-paint'

// The one painted map of the bus stop: steel, paint, roof sheet, the stop flag, route plates, bills and what the
// queue carries. Nothing here is a photograph. The stop is not in the project's sources: the flag, the plates and
// the notices are painted from general memory of Kowloon Motor Bus stops of the 1980s and are provisional.
export const BUS = {
  paint: [0, 0, 256, 256] as Rect,
  galv: [256, 0, 256, 256] as Rect,
  rust: [512, 0, 128, 128] as Rect,
  concrete: [640, 0, 128, 128] as Rect,
  wood: [768, 0, 256, 128] as Rect,
  cloth: [512, 128, 128, 128] as Rect,
  pleat: [640, 128, 128, 128] as Rect,
  orange: [768, 128, 128, 128] as Rect,
  binLabel: [896, 128, 128, 128] as Rect,
  roofTop: [0, 256, 512, 512] as Rect,
  roofUnder: [512, 256, 256, 512] as Rect,
  flag: [768, 256, 256, 256] as Rect,
  plates: [768, 512, 256, 256] as Rect,
  notice: [512, 768, 256, 256] as Rect,
  bills: [768, 768, 256, 256] as Rect,
  paper: [0, 768, 512, 256] as Rect,
}

// Route plates, top to bottom. The numbers and ends are recalled KMB services of the district; they are not checked
// against a 1989 route list and should be treated as invented.
const ROUTES: [string, string, string][] = [
  ['1', '尖沙咀碼頭', 'STAR FERRY'],
  ['10', '大角咀', 'TAI KOK TSUI'],
  ['11D', '觀塘碼頭', 'KWUN TONG FERRY'],
  ['113', '堅尼地城', 'KENNEDY TOWN'],
]

const fill = (c: Ctx, [x, y, w, h]: Rect, colour: string) => { c.fillStyle = colour; c.fillRect(x, y, w, h) }
const inside = (c: Ctx, [x, y, w, h]: Rect, draw: () => void) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(); c.restore() }

// Gloss paint on the shelter frame: a grey green that has chalked, chipped to red oxide primer and rusted through.
function framePaint(c: Ctx) {
  const r = BUS.paint
  fill(c, r, '#7f9486')
  mottle(c, r, 3, 12, 16, 5, .1)
  runs(c, r, 5, 26, 'rgba(60,52,40,.3)', 150, 6)
  chips(c, r, 7, 16, '#7d4a38', '#a9b8ab', 9)
  chips(c, r, 9, 9, '#5a3120', '#7d4a38', 5)
  specks(c, r, 11, 240, ['rgba(40,34,26,.45)', 'rgba(210,220,210,.35)'], .4, 1.6)
}

// Hot-dip galvanised steel gone dull: grey with a faint spangle, white bloom and the first brown at scratches.
function galvanised(c: Ctx) {
  const r = BUS.galv
  fill(c, r, '#8f9494')
  mottle(c, r, 13, 14, 12, 9)
  specks(c, r, 15, 520, ['rgba(200,206,206,.25)', 'rgba(90,96,98,.25)'], 2, 7)
  specks(c, r, 17, 70, ['rgba(226,230,228,.35)'], 3, 12)
  runs(c, r, 19, 12, 'rgba(120,74,40,.4)', 120, 3)
  specks(c, r, 21, 90, ['rgba(110,66,36,.5)', 'rgba(40,40,40,.4)'], .5, 2)
}

function rust(c: Ctx) {
  const r = BUS.rust
  fill(c, r, '#6b3f26')
  mottle(c, r, 23, 30, 26, 6, .5)
  specks(c, r, 25, 300, ['rgba(40,22,12,.5)', 'rgba(170,96,44,.5)', 'rgba(205,140,70,.35)'], .5, 3)
}

function concrete(c: Ctx) {
  const r = BUS.concrete
  fill(c, r, '#8d8a80')
  mottle(c, r, 27, 22, 14, 5)
  specks(c, r, 29, 200, ['rgba(60,58,52,.4)', 'rgba(190,186,172,.4)'], .5, 2.4)
  runs(c, r, 31, 8, 'rgba(110,70,40,.35)', 90, 5)
}

// Bench planks: brown gloss worn through to grey wood along the front edge where people sit, grain along the plank.
function wood(c: Ctx) {
  const r = BUS.wood, [x, y, w, h] = r
  fill(c, r, '#6d4a2f')
  mottle(c, r, 33, 14, 14, 3, .3, 6)
  inside(c, r, () => {
    const rnd = seed(35)
    for (let i = 0; i < 130; i++) {
      c.strokeStyle = rnd() < .5 ? 'rgba(40,24,12,.3)' : 'rgba(170,150,120,.28)'; c.lineWidth = .6 + rnd()
      const py = rnd() * h, px = rnd() * w, long = 30 + rnd() * 120
      c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + long * .3, py + rnd() * 3 - 1.5, px + long * .6, py + rnd() * 3 - 1.5, px + long, py + rnd() * 2 - 1); c.stroke()
    }
    // Bare, silvered wood where the paint has gone.
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(150,140,124,' + (.15 + rnd() * .25) + ')'
      c.beginPath(); c.ellipse(rnd() * w, h * (.6 + rnd() * .4), 30 + rnd() * 70, 1.5 + rnd() * 4, 0, 0, 7); c.fill()
    }
  })
  specks(c, [x, y, w, h], 37, 60, ['rgba(30,20,12,.5)'], .5, 2)
}

// Bag canvas, and the pleats of a school dress (light folds running down the cloth).
function cloths(c: Ctx) {
  const a = BUS.cloth, b = BUS.pleat
  fill(c, a, '#9a9078')
  mottle(c, a, 39, 16, 14, 5)
  inside(c, a, () => {
    c.globalAlpha = .12
    for (let i = 0; i < 128; i += 2) { c.fillStyle = '#2a2418'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    c.globalAlpha = 1
  })
  specks(c, a, 41, 40, ['rgba(50,40,30,.3)'], 2, 9)
  fill(c, b, '#f2f2f2')
  inside(c, b, () => {
    for (let i = 0; i < 8; i++) {
      const fold = c.createLinearGradient(i * 16, 0, i * 16 + 16, 0)
      fold.addColorStop(0, 'rgba(0,0,0,.34)'); fold.addColorStop(.18, 'rgba(0,0,0,.05)'); fold.addColorStop(.8, 'rgba(255,255,255,.0)'); fold.addColorStop(1, 'rgba(0,0,0,.2)')
      c.fillStyle = fold; c.fillRect(i * 16, 0, 16, 128)
    }
    const hem = c.createLinearGradient(0, 100, 0, 128); hem.addColorStop(0, 'rgba(0,0,0,0)'); hem.addColorStop(1, 'rgba(0,0,0,.18)')
    c.fillStyle = hem; c.fillRect(0, 100, 128, 28)
  })
  mottle(c, b, 43, 8, 5, 6)
}

// The litter bin's orange plastic, sun-bleached and scuffed, and its printed panel.
function bin(c: Ctx) {
  const o = BUS.orange, l = BUS.binLabel
  // The swatch is small and is drawn out over the whole tub, so it is kept soft: one even colour bleached paler
  // toward the top by the sun, a fine grain, a few thin scuffs and rain runs, and street dirt at the foot. Anything
  // bolder would show as blotches a hand wide.
  fill(c, o, '#d4621d')
  inside(c, o, () => {
    const sun = c.createLinearGradient(0, 0, 0, 128); sun.addColorStop(0, 'rgba(244,196,150,.3)'); sun.addColorStop(.5, 'rgba(244,196,150,.08)'); sun.addColorStop(1, 'rgba(60,30,14,.12)')
    c.fillStyle = sun; c.fillRect(0, 0, 128, 128)
    let seed = 4517
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(250,214,180,.07)' : 'rgba(70,34,14,.07)'; c.fillRect(r() * 128, r() * 128, 1, 1) }
    for (let i = 0; i < 9; i++) { const x = r() * 128, y = 10 + r() * 60, run = c.createLinearGradient(0, y, 0, y + 40 + r() * 30); run.addColorStop(0, 'rgba(56,40,26,.16)'); run.addColorStop(1, 'rgba(56,40,26,0)'); c.fillStyle = run; c.fillRect(x, y, 1, 70) }
    c.strokeStyle = 'rgba(246,220,196,.22)'; c.lineWidth = .7
    for (let i = 0; i < 12; i++) { const x = r() * 128, y = 30 + r() * 90; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 8); c.stroke() }
    const foot = c.createLinearGradient(0, 92, 0, 128); foot.addColorStop(0, 'rgba(48,38,28,0)'); foot.addColorStop(1, 'rgba(48,38,28,.42)'); c.fillStyle = foot; c.fillRect(0, 92, 128, 36)
  })
  fill(c, l, '#d8641c')
  inside(c, l, () => {
    c.fillStyle = '#ece6d2'; c.fillRect(8, 10, 112, 108)
    c.fillStyle = '#1f1d1a'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 22px ' + BRUSH; c.fillText('市政局', 64, 28)
    c.font = '700 8px Arial, sans-serif'; c.fillText('URBAN COUNCIL', 64, 46)
    c.fillStyle = '#b3261c'; c.font = '700 15px ' + BRUSH; c.fillText('保持香港清潔', 64, 70)
    c.font = '700 8px Arial, sans-serif'; c.fillText('KEEP HONG KONG CLEAN', 64, 90)
    c.fillStyle = '#1f1d1a'; c.font = '700 9px Arial, sans-serif'; c.fillText('LITTER  廢紙', 64, 106)
  })
  mottle(c, l, 51, 10, 10, 4)
  chips(c, l, 53, 14, '#d8641c', '#f3eee0', 7)
  runs(c, l, 55, 8, 'rgba(50,36,24,.35)', 90, 5)
}

const seed = (s: number) => () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296

// A corrugated sheet seen from above: ten waves across the picture, the slope running down it. Grey zinc with white
// bloom, dirt lying in the valleys, rust creeping from the laps and from every hook bolt.
function roofTop(c: Ctx) {
  const r = BUS.roofTop, [, , w, h] = r, rnd = seed(57)
  fill(c, r, '#8c8f8a')
  mottle(c, r, 59, 14, 20, 5, .12)
  inside(c, r, () => {
    const wave = w / 10
    for (let i = 0; i < 10; i++) {
      // Crest at the middle of each wave, valley at its edges.
      const g = c.createLinearGradient(i * wave, 0, (i + 1) * wave, 0)
      g.addColorStop(0, 'rgba(38,34,26,.5)'); g.addColorStop(.22, 'rgba(38,34,26,.12)'); g.addColorStop(.42, 'rgba(236,240,236,.2)'); g.addColorStop(.58, 'rgba(236,240,236,.08)'); g.addColorStop(.8, 'rgba(38,34,26,.2)'); g.addColorStop(1, 'rgba(38,34,26,.5)')
      c.fillStyle = g; c.fillRect(i * wave, 0, wave, h)
      // Silt and leaf mould lying in the valley, thicker toward the low end.
      for (let k = 0; k < 9; k++) {
        c.fillStyle = 'rgba(52,44,30,' + (.15 + rnd() * .3) + ')'
        const py = h * (.2 + rnd() * .8), long = 20 + rnd() * 110
        c.fillRect(i * wave - 3 - rnd() * 3, py, 6 + rnd() * 5, long)
      }
    }
    // Rust: long stains down the fall from bolts on three purlin lines, and patches at the top and bottom laps.
    for (const line of [.14, .5, .86]) for (let i = 0; i < 10; i += 2) {
      const px = (i + .5) * wave, py = line * h
      const stain = c.createLinearGradient(0, py, 0, py + 150)
      stain.addColorStop(0, 'rgba(122,62,28,.75)'); stain.addColorStop(1, 'rgba(122,62,28,0)')
      c.fillStyle = stain; c.fillRect(px - 5 - rnd() * 4, py, 10 + rnd() * 8, 60 + rnd() * 90)
      c.fillStyle = 'rgba(70,34,16,.8)'; c.beginPath(); c.arc(px, py, 7, 0, 7); c.fill()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(' + (110 + rnd() * 40) + ',' + (58 + rnd() * 20) + ',26,' + (.2 + rnd() * .4) + ')'
      c.beginPath(); c.ellipse(rnd() * w, rnd() < .5 ? rnd() * 34 : h - rnd() * 60, 8 + rnd() * 30, 5 + rnd() * 16, 0, 0, 7); c.fill()
    }
    // White rust and bird lime.
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(224,228,222,' + (.1 + rnd() * .25) + ')'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 16, 3 + rnd() * 10, rnd() * 3, 0, 7); c.fill() }
  })
  specks(c, r, 61, 500, ['rgba(40,34,26,.45)', 'rgba(110,60,30,.4)'], .5, 2.5)
}

// The same sheet from below: cleaner zinc that never sees rain, cobweb grey in the valleys, rust rings at the bolts.
function roofUnder(c: Ctx) {
  const r = BUS.roofUnder, [, , w, h] = r, rnd = seed(63)
  fill(c, r, '#9a9d99')
  mottle(c, r, 65, 12, 14, 6)
  specks(c, r, 67, 420, ['rgba(214,220,218,.22)', 'rgba(96,102,104,.22)'], 2, 6)
  inside(c, r, () => {
    const wave = w / 10
    for (let i = 0; i < 10; i++) {
      const g = c.createLinearGradient(i * wave, 0, (i + 1) * wave, 0)
      g.addColorStop(0, 'rgba(240,242,238,.16)'); g.addColorStop(.5, 'rgba(26,26,24,.42)'); g.addColorStop(1, 'rgba(240,242,238,.16)')
      c.fillStyle = g; c.fillRect(i * wave, 0, wave, h)
    }
    for (const line of [.14, .5, .86]) for (let i = 0; i < 10; i += 2) {
      const px = (i + .5) * wave, py = line * h
      c.fillStyle = 'rgba(126,66,30,.4)'; c.beginPath(); c.ellipse(px, py, 4 + rnd() * 3, 6 + rnd() * 8, 0, 0, 7); c.fill()
    }
    // Soot and damp along the low edge and the laps.
    const low = c.createLinearGradient(0, h - 90, 0, h); low.addColorStop(0, 'rgba(50,44,34,0)'); low.addColorStop(1, 'rgba(50,44,34,.45)')
    c.fillStyle = low; c.fillRect(0, h - 90, w, 90)
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(120,70,36,' + (.08 + rnd() * .14) + ')'; c.beginPath(); c.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 8, 6 + rnd() * 26, 0, 0, 7); c.fill() }
  })
}

// The stop flag: a cream disc in a red ring. Layout from memory of the type; the wording is the plain one.
function flag(c: Ctx) {
  const r = BUS.flag
  fill(c, r, '#a32219')
  inside(c, r, () => {
    c.fillStyle = '#b3261c'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill()
    c.fillStyle = '#e9dfc2'; c.beginPath(); c.arc(128, 128, 100, 0, 7); c.fill()
    // A red bar across the middle carries the English.
    c.fillStyle = '#b3261c'; c.fillRect(22, 108, 212, 44)
    c.fillStyle = '#e9dfc2'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '900 30px Arial, sans-serif'; c.fillText('BUS STOP', 128, 131)
    c.font = '900 13px Arial, sans-serif'
    // Lettering round the ring.
    const ring = (text: string, from: number, to: number, radius: number, flip: boolean) => [...text].forEach((ch, i, all) => {
      const a = from + (to - from) * (all.length > 1 ? i / (all.length - 1) : .5)
      c.save(); c.translate(128 + Math.cos(a) * radius, 128 + Math.sin(a) * radius); c.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); c.fillText(ch, 0, 0); c.restore()
    })
    ring('KOWLOON MOTOR BUS', -Math.PI * .86, -Math.PI * .14, 113, false)
    ring('(1933) LTD.', Math.PI * .68, Math.PI * .32, 113, true)
  })
  brush(c, '九巴', r[0] + 128, r[1] + 72, 46, '#b3261c', false, 1.1, 3)
  brush(c, '巴士站', r[0] + 128, r[1] + 190, 40, '#b3261c', false, 1.08, 5)
  mottle(c, r, 69, 10, 12, 5)
  chips(c, r, 71, 26, '#5d5f5c', '#f1ead6', 9)
  runs(c, r, 73, 14, 'rgba(70,50,34,.35)', 150, 5)
  specks(c, r, 75, 80, ['rgba(60,40,26,.5)'], .5, 2)
}

// Four enamelled route plates, 256 x 64 each: the number in red, the far end in Chinese and English.
function plates(c: Ctx) {
  const [x, y] = BUS.plates
  ROUTES.forEach(([number, chinese, english], i) => {
    const r: Rect = [x, y + i * 64, 256, 64]
    fill(c, r, '#e7dfc6')
    inside(c, r, () => {
      c.strokeStyle = '#b3261c'; c.lineWidth = 3; c.strokeRect(4, 4, 248, 56)
      c.fillStyle = '#b3261c'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.font = '900 ' + (number.length > 2 ? 34 : 42) + 'px Arial, sans-serif'; c.fillText(number, 48, 34)
      c.fillStyle = '#23211e'; c.font = '700 12px Arial, sans-serif'; c.fillText(english, 172, 48)
    })
    brush(c, chinese, r[0] + 172, r[1] + 22, chinese.length > 4 ? 23 : 26, '#23211e', false, 1.05, 7 + i)
    chips(c, r, 77 + i, 7, '#2b2a28', '#f4eedc', 6)
    runs(c, r, 81 + i, 5, 'rgba(110,64,34,.4)', 50, 4)
  })
  mottle(c, BUS.plates, 85, 9, 9, 6)
}

// The company's notice in its frame: fares and first and last buses on a sheet that has yellowed and cockled.
function notice(c: Ctx) {
  const r = BUS.notice
  fill(c, r, '#d9d2b8')
  inside(c, r, () => {
    c.fillStyle = '#b3261c'; c.fillRect(10, 10, 236, 34)
    c.fillStyle = '#efe8d2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 17px ' + BRUSH
    c.fillText('九龍巴士（一九三三）有限公司', 128, 28)
    c.fillStyle = '#26231f'; c.font = '700 15px ' + BRUSH; c.fillText('乘客須知　車費及班次', 128, 60)
    c.font = '700 8px Arial, sans-serif'; c.fillText('ROUTE · 路線      FARE · 車費      FIRST · 頭班      LAST · 尾班', 128, 80)
    c.strokeStyle = 'rgba(38,35,31,.7)'; c.lineWidth = 1
    ROUTES.forEach(([number], i) => {
      const py = 92 + i * 30
      c.strokeRect(14, py, 228, 30)
      c.font = '900 16px Arial, sans-serif'; c.textAlign = 'left'; c.fillText(number, 22, py + 16)
      c.font = '700 10px Arial, sans-serif'
      // Fares and hours are invented.
      c.fillText(['$1.80', '$1.50', '$2.00', '$4.60'][i], 84, py + 16); c.fillText(['5.40', '5.55', '6.00', '6.10'][i] + ' am', 140, py + 16); c.fillText(['12.05', '11.40', '11.30', '11.50'][i] + ' pm', 194, py + 16)
    })
    c.textAlign = 'center'; c.font = '700 11px ' + BRUSH; c.fillText('請排隊上車　先下後上　自備輔幣　恕不找贖', 128, 228)
    c.font = '700 7px Arial, sans-serif'; c.fillText('PLEASE QUEUE · TENDER EXACT FARE · NO CHANGE GIVEN', 128, 242)
  })
  mottle(c, r, 87, 8, 16, 3, .5)
  runs(c, r, 89, 9, 'rgba(120,96,50,.3)', 200, 14)
  specks(c, r, 91, 60, ['rgba(70,56,36,.35)'], .5, 2.5)
}

// Four pasted bills. Every name and telephone number is invented.
function bills(c: Ctx) {
  const [x, y] = BUS.bills
  const sheets: [string, string, string[], string][] = [
    ['#e9e2cc', '#b3261c', ['通渠', '免棚'], '3-296418'],
    ['#e2d24e', '#1d1b18', ['搬屋', '平快'], '3-817302'],
    ['#e6ded0', '#1e3f7a', ['吉房', '招租'], '3-205566'],
    ['#eec9c4', '#1d1b18', ['補習', '中英數'], '3-764120'],
  ]
  sheets.forEach(([paper, ink, lines, phone], i) => {
    const r: Rect = [x + (i % 2) * 128, y + Math.floor(i / 2) * 128, 128, 128]
    fill(c, r, paper)
    lines.forEach((line, k) => brush(c, line, r[0] + 64, r[1] + 30 + k * 38, line.length > 2 ? 28 : 36, ink, false, 1.05, 11 + i + k))
    inside(c, r, () => { c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 19px Arial, sans-serif'; c.fillText(phone, 64, 108) })
    mottle(c, r, 93 + i, 10, 14, 4, .4)
    runs(c, r, 97 + i, 6, 'rgba(80,60,40,.3)', 100, 8)
  })
}

// A Chinese broadsheet: the front page on the left half, an inside spread page on the right. The masthead
// (Kai Ming Daily) and every headline are invented.
function paper(c: Ctx) {
  const r = BUS.paper, rnd = seed(101)
  fill(c, r, '#d6d0bd')
  const page = (ox: number, front: boolean) => inside(c, [r[0] + ox, r[1], 256, 256], () => {
    // Columns of vertical type: fine broken strokes, read top to bottom.
    const type = (x0: number, y0: number, w: number, h: number) => {
      for (let px = x0; px < x0 + w; px += 3.2) for (let py = y0; py < y0 + h; py += 3.1) if (rnd() > .14) { c.fillStyle = 'rgba(30,28,26,' + (.5 + rnd() * .4) + ')'; c.fillRect(px, py, 2.1, 2.2) }
    }
    const picture = (x0: number, y0: number, w: number, h: number) => {
      const g = c.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, '#77756e'); g.addColorStop(.5, '#3d3c39'); g.addColorStop(1, '#8b8980')
      c.fillStyle = g; c.fillRect(x0, y0, w, h)
      for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(' + (rnd() < .5 ? '20,20,20' : '190,188,176') + ',.35)'; c.beginPath(); c.ellipse(x0 + rnd() * w, y0 + rnd() * h, 3 + rnd() * w * .2, 3 + rnd() * h * .25, 0, 0, 7); c.fill() }
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'
    if (front) {
      c.fillStyle = '#b02a20'; c.fillRect(196, 10, 50, 120)
      c.fillStyle = '#e8e2cf'; c.font = '700 26px ' + BRUSH
      ;[...'啟明日報'].forEach((ch, i) => c.fillText(ch, 221, 28 + i * 28))
      c.fillStyle = '#1e1c1a'; c.font = '900 22px ' + BRUSH
      ;[...'颱風逼近本港'].forEach((ch, i) => c.fillText(ch, 176, 24 + i * 23))
      c.font = '700 13px ' + BRUSH
      ;[...'天文台今晨懸掛三號風球'].forEach((ch, i) => c.fillText(ch, 156, 16 + i * 12.4))
      picture(60, 12, 84, 62)
      type(60, 80, 84, 60); type(10, 12, 44, 128); type(10, 150, 236, 40)
      c.fillStyle = '#1e1c1a'; c.fillRect(10, 144, 236, 1.5); c.fillRect(10, 196, 236, 1.5)
      picture(10, 202, 60, 46); type(76, 202, 170, 46)
    } else {
      c.fillStyle = '#1e1c1a'; c.font = '900 18px ' + BRUSH
      ;[...'馬經'].forEach((ch, i) => c.fillText(ch, 236, 22 + i * 20))
      type(170, 60, 76, 80); type(10, 12, 150, 44)
      picture(96, 62, 68, 52); type(10, 62, 80, 78); type(96, 118, 68, 22)
      c.fillStyle = '#1e1c1a'; c.fillRect(10, 146, 236, 1.5)
      // A racing form table and small advertisements.
      c.strokeStyle = 'rgba(30,28,26,.7)'; c.lineWidth = .8
      for (let i = 0; i < 9; i++) c.strokeRect(10 + i * 18, 152, 18, 60)
      type(12, 156, 160, 52)
      c.strokeRect(178, 152, 68, 96); c.font = '900 15px ' + BRUSH; c.fillText('平治洋服', 212, 168); type(184, 182, 56, 60)
      type(10, 218, 162, 30)
    }
  })
  page(0, true); page(256, false)
  mottle(c, r, 103, 9, 8, 4, .5)
  // The fold down the middle of each page and a soft crease.
  inside(c, r, () => { for (const px of [128, 384]) { const g = c.createLinearGradient(px - 5, 0, px + 5, 0); g.addColorStop(0, 'rgba(60,50,40,0)'); g.addColorStop(.5, 'rgba(60,50,40,.22)'); g.addColorStop(1, 'rgba(60,50,40,0)'); c.fillStyle = g; c.fillRect(px - 5, 0, 10, 256) } })
}

function paintAll(c: Ctx) {
  c.fillStyle = '#808080'; c.fillRect(0, 0, 1024, 1024)
  framePaint(c); galvanised(c); rust(c); concrete(c); wood(c); cloths(c); bin(c)
  roofTop(c); roofUnder(c); flag(c); plates(c); notice(c); bills(c); paper(c)
}

let made: T.MeshStandardMaterial | undefined
// One material for everything that is not a person. Both faces are drawn: the roof sheet, the bin's hood and the
// newspaper are single skins. Tints are per-vertex colours over the painted map.
export function stopFinish() {
  if (made) return made
  const map = letteredMap(1024, paintAll)
  made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .62, metalness: .12, vertexColors: true, side: T.DoubleSide })
  made.name = 'bus-stop'
  return made
}
