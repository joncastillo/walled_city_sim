import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { seeded } from './canvas-lorry-kit'
import { BRUSH, withBrush } from './canvas-lorry-skins'

// Painted pictures for the delivery set down at the kerb. Every one is drawn in code. Nothing is copied from a
// photograph: the drinks firm (Wing Tai), the wholesaler on the delivery note (Hop Hing Hong), every label, number
// and price are invented.
type Ctx = CanvasRenderingContext2D
type Rect = [number, number, number, number]

export const cells = {
  wood: [0, 0, 512, 256], stencil: [0, 256, 512, 128], orange: [512, 0, 128, 256], sarsi: [640, 0, 128, 256], raffia: [768, 0, 64, 256],
  paint: [832, 0, 192, 256], note: [512, 256, 256, 320], stone: [768, 256, 256, 256], sack: [0, 384, 512, 384], iron: [512, 576, 128, 128],
  tyre: [640, 576, 128, 128], band: [768, 512, 256, 64], plate: [768, 576, 256, 192], grip: [512, 704, 128, 64],
} satisfies Record<string, Rect>
export type Cell = keyof typeof cells
export const cell = (name: Cell, inset = 1.5) => { const [x, y, w, h] = cells[name]; return [(x + inset) / 1024, 1 - (y + h - inset) / 1024, (x + w - inset) / 1024, 1 - (y + inset) / 1024] }
// A part of a cell, in fractions of it, so that each board gets its own stretch of grain.
export const within = (name: Cell, u0: number, v0: number, u1: number, v1: number) => { const [a, b, c, d] = cell(name); return [a + (c - a) * u0, b + (d - b) * v0, a + (c - a) * u1, b + (d - b) * v1] }

function speckle(c: Ctx, w: number, h: number, r: () => number, n: number, tones: string[], size = 3, alpha = .2) {
  for (let i = 0; i < n; i++) { c.globalAlpha = alpha * (.3 + r() * .7); c.fillStyle = tones[Math.floor(r() * tones.length)]; c.fillRect(r() * w, r() * h, 1 + r() * size, 1 + r() * size) }
  c.globalAlpha = 1
}
// Sawn softwood gone grey-brown: long grain, a few knots, dirt in the pores.
function boards(c: Ctx, w: number, h: number, r: () => number, base: string) {
  c.fillStyle = base; c.fillRect(0, 0, w, h)
  for (let i = 0; i < h * 1.6; i++) { const y = r() * h; c.strokeStyle = r() < .55 ? 'rgba(58,40,22,' + (.08 + r() * .22) + ')' : 'rgba(226,204,160,' + (.06 + r() * .14) + ')'; c.lineWidth = .5 + r() * 1.4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + (r() - .5) * 7, w * .7, y + (r() - .5) * 7, w, y + (r() - .5) * 5); c.stroke() }
  for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, rad = 3 + r() * 6; c.fillStyle = 'rgba(52,32,16,.6)'; c.beginPath(); c.ellipse(x, y, rad * 1.5, rad, 0, 0, 6.3); c.fill(); c.strokeStyle = 'rgba(40,24,12,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, rad * 2.6, rad * 1.8, 0, 0, 6.3); c.stroke() }
  for (let i = 0; i < 24; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * 40, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(40,30,20,' + (.1 + r() * .16) + ')'); g.addColorStop(1, 'rgba(40,30,20,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
}

// One soft drink bottle unrolled: the crown cap along the top, clear glass at the neck, the drink below it and
// a printed label (these bottles had the label fired on in white and one colour).
function bottle(c: Ctx, w: number, h: number, r: () => number, drink: string, ink: string, name: string) {
  c.fillStyle = '#93a79c'; c.fillRect(0, 0, w, h)
  const glass = c.createLinearGradient(0, 0, w, 0)
  for (const [at, tone] of [[0, 'rgba(255,255,255,0)'], [.12, 'rgba(255,255,255,.55)'], [.2, 'rgba(255,255,255,0)'], [.62, 'rgba(20,30,26,.3)'], [.8, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']] as const) glass.addColorStop(at, tone)
  // The drink stands a little below the cap.
  c.fillStyle = drink; c.fillRect(0, 62, w, h - 62)
  const deep = c.createLinearGradient(0, 62, 0, h); deep.addColorStop(0, 'rgba(255,255,255,.14)'); deep.addColorStop(1, 'rgba(0,0,0,.3)')
  c.fillStyle = deep; c.fillRect(0, 62, w, h - 62)
  // The label, twice round.
  for (const x of [w * .25, w * .75]) {
    c.fillStyle = '#efe9d8'; c.beginPath(); c.ellipse(x, 150, 26, 34, 0, 0, 6.3); c.fill()
    c.fillStyle = ink; c.beginPath(); c.ellipse(x, 150, 22, 30, 0, 0, 6.3); c.fill()
    c.fillStyle = '#efe9d8'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 20px ' + BRUSH; c.fillText(name[0], x, 138); c.fillText(name[1], x, 160)
    c.font = 'bold 7px Arial, sans-serif'; c.fillText('WING TAI', x, 176)
  }
  c.fillStyle = glass; c.fillRect(0, 0, w, h)
  // Scuff rings where bottles rub in the crate, and dust.
  for (const y of [100, 204, 236]) { c.fillStyle = 'rgba(226,230,222,.3)'; c.fillRect(0, y, w, 3) }
  speckle(c, w, h, r, 260, ['#e8ece4', '#3a4640'], 2, .25)
  // The crown cap: tinplate, fluted skirt, a little rust.
  c.fillStyle = '#b9b6aa'; c.fillRect(0, 0, w, 22)
  for (let x = 0; x < w; x += 6) { c.fillStyle = 'rgba(60,58,50,.5)'; c.fillRect(x, 12, 2.5, 10) }
  c.fillStyle = ink; c.fillRect(0, 0, w, 9)
  speckle(c, w, 22, r, 60, ['#7a4a24'], 2, .6)
}

function paint(c: Ctx) {
  const r = seeded(613)
  c.clearRect(0, 0, 1024, 1024)
  const into = (name: Cell, draw: (w: number, h: number) => void) => { const [x, y, w, h] = cells[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore() }
  into('wood', (w, h) => boards(c, w, h, r, '#97805c'))
  // The side board of a crate with the bottler's stencil in red, half worn off.
  into('stencil', (w, h) => {
    boards(c, w, h, r, '#a08862')
    c.fillStyle = 'rgba(150,34,26,.82)'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 60px ' + BRUSH; c.fillText('\u6c38\u6cf0\u6c7d\u6c34', w / 2, 50)
    c.font = 'bold 24px Arial, sans-serif'; c.fillText('WING TAI AERATED WATERS', w / 2, 104)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(160,136,98,' + (.3 + r() * .6) + ')'; c.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 2) }
    c.globalCompositeOperation = 'source-over'
  })
  into('orange', (w, h) => bottle(c, w, h, r, '#d9781c', '#c0391f', '\u6a59\u6c41'))
  into('sarsi', (w, h) => bottle(c, w, h, r, '#3a1d12', '#1f5a3a', '\u6c99\u58eb'))
  // Pink plastic raffia: split film, streaky along its length (the picture's height).
  into('raffia', (w, h) => {
    c.fillStyle = '#e8739a'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 70; i++) { const x = r() * w; c.fillStyle = r() < .5 ? 'rgba(255,214,228,' + (.2 + r() * .5) + ')' : 'rgba(170,40,88,' + (.15 + r() * .35) + ')'; c.fillRect(x, 0, .6 + r() * 2.4, h) }
  })
  // The barrow's paint: works blue over red oxide, worn to steel on every edge and rusted there.
  into('paint', (w, h) => {
    c.fillStyle = '#2f5d86'; c.fillRect(0, 0, w, h)
    speckle(c, w, h, r, 1600, ['#173650', '#6f9cc0', '#20405c'], 3, .25)
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, size = 3 + r() * 12
      for (const [tone, scale] of [['rgba(124,60,42,.85)', 1], ['rgba(70,42,26,.9)', .6], ['rgba(150,150,146,.7)', .3]] as const) {
        if (scale < 1 && r() < .35) continue
        c.fillStyle = tone; c.beginPath()
        for (let n = 0; n < 9; n++) { const a = n / 9 * 6.283, d = size * scale * (.45 + r() * .75); c.lineTo(x + Math.cos(a) * d * 1.5, y + Math.sin(a) * d * .8) }
        c.fill()
      }
    }
    for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, rad = 8 + r() * 30, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(44,38,30,' + (.12 + r() * .2) + ')'); g.addColorStop(1, 'rgba(44,38,30,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  })
  // The delivery note: a printed form from a wholesaler, filled in with a ball pen, the firm's chop in red.
  into('note', (w, h) => {
    c.fillStyle = '#e6dcc0'; c.fillRect(0, 0, w, h)
    speckle(c, w, h, r, 500, ['#b9ab86', '#f4eedc'], 2, .2)
    c.fillStyle = '#7a1f1c'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 30px ' + BRUSH; c.fillText('\u5408\u8208\u884c', w / 2, 26)
    c.font = 'bold 17px ' + BRUSH; c.fillText('\u9001 \u8ca8 \u55ae', w / 2, 54)
    c.font = '9px Arial, sans-serif'; c.fillText('HOP HING HONG  \u00b7  DELIVERY NOTE', w / 2, 72)
    c.textAlign = 'left'; c.font = 'bold 11px Arial, sans-serif'; c.fillText('No. 04826', 168, 92)
    c.strokeStyle = 'rgba(122,31,28,.75)'; c.lineWidth = 1
    for (let y = 104; y <= 272; y += 24) { c.beginPath(); c.moveTo(12, y); c.lineTo(w - 12, y); c.stroke() }
    for (const x of [12, 150, 196, w - 12]) { c.beginPath(); c.moveTo(x, 104); c.lineTo(x, 272); c.stroke() }
    c.font = 'bold 12px ' + BRUSH; c.fillStyle = '#7a1f1c'; c.fillText('\u8ca8\u540d', 60, 116); c.fillText('\u6578\u91cf', 160, 116); c.fillText('\u9280\u78bc', 208, 116)
    // What was set down, in blue ball pen.
    c.fillStyle = '#22347a'; c.font = '17px ' + BRUSH
    const lines: [string, string, string][] = [['\u6a59\u6c41\u6c7d\u6c34', '\u58f9\u7bb1', '18.00'], ['\u6c99\u58eb', '\u58f9\u7bb1', '18.00'], ['\u96ea\u689d', '\u58f9\u689d', '6.00'], ['\u77f3\u6cb9\u6c23', '\u53c1\u7f50', '135.00'], ['\u96dc\u8ca8', '\u4f0d\u7bb1', '\u2014']]
    lines.forEach(([what, how, price], i) => { const y = 140 + i * 24; c.save(); c.translate(0, y); c.rotate(-.02 + r() * .03); c.fillText(what, 20 + r() * 6, 0); c.fillText(how, 154, 0); c.font = '13px Arial, sans-serif'; c.fillText(price, 202, 0); c.font = '17px ' + BRUSH; c.restore() })
    c.fillText('\u4e00\u4e5d\u516b\u4e5d\u5e74', 20, 292)
    c.strokeStyle = 'rgba(176,36,30,.7)'; c.lineWidth = 2.5; c.strokeRect(176, 278, 60, 30)
    c.fillStyle = 'rgba(176,36,30,.7)'; c.font = 'bold 15px ' + BRUSH; c.fillText('\u8ca8\u5df2\u6536\u59a5', 178, 293)
    // Damp at one corner and a thumb mark.
    const damp = c.createRadialGradient(20, h - 10, 4, 20, h - 10, 90); damp.addColorStop(0, 'rgba(120,104,70,.4)'); damp.addColorStop(1, 'rgba(120,104,70,0)'); c.fillStyle = damp; c.fillRect(0, h - 110, 120, 110)
    c.fillStyle = 'rgba(70,60,44,.22)'; c.beginPath(); c.ellipse(210, 230, 13, 18, .5, 0, 6.3); c.fill()
  })
  // A lump of broken concrete: cement grey with aggregate showing on the broken faces.
  into('stone', (w, h) => {
    c.fillStyle = '#8f8c84'; c.fillRect(0, 0, w, h)
    speckle(c, w, h, r, 2600, ['#b7b4aa', '#5d5a54', '#a39a88'], 3, .35)
    for (let i = 0; i < 70; i++) { c.fillStyle = ['#6f6a62', '#b9b2a2', '#7d6e5c', '#55524e'][Math.floor(r() * 4)]; c.beginPath(); c.ellipse(r() * w, r() * h, 2 + r() * 7, 2 + r() * 5, r() * 3, 0, 6.3); c.fill() }
    for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * h, rad = 10 + r() * 36, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(46,42,36,.3)'); g.addColorStop(1, 'rgba(46,42,36,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  })
  // A jute sack folded under the ice, soaked dark where the block stands and the melt runs.
  into('sack', (w, h) => {
    c.fillStyle = '#8f7a52'; c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const over = (x + y) / 2 % 2 < 1; c.fillStyle = over ? 'rgba(206,186,140,' + (.1 + r() * .3) + ')' : 'rgba(54,40,22,' + (.1 + r() * .3) + ')'; c.fillRect(x, y, 2, 2) }
    // Creases where it was folded, and the miller's stencil showing on the upper fold.
    for (let i = 0; i < 9; i++) { const y = r() * h; c.strokeStyle = i % 2 ? 'rgba(40,30,16,.35)' : 'rgba(220,200,156,.25)'; c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + (r() - .5) * 40, w * .7, y + (r() - .5) * 40, w, y + (r() - .5) * 30); c.stroke() }
    c.fillStyle = 'rgba(30,40,90,.45)'; c.font = 'bold 54px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('50 KG', w * .3, h * .2)
    // Soaked dark by the melt, almost to the edges.
    const wet = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * .56); wet.addColorStop(0, 'rgba(30,24,14,.8)'); wet.addColorStop(.75, 'rgba(34,26,16,.66)'); wet.addColorStop(1, 'rgba(40,30,18,.2)')
    c.fillStyle = wet; c.fillRect(0, 0, w, h)
  })
  into('iron', (w, h) => { c.fillStyle = '#2b2622'; c.fillRect(0, 0, w, h); speckle(c, w, h, r, 900, ['#5a3a24', '#151312', '#6e4a2c', '#4c4a48'], 3, .5) })
  into('tyre', (w, h) => { c.fillStyle = '#232322'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { c.fillStyle = '#0e0e0e'; c.fillRect(x, h * .3, 3, h * .4) } speckle(c, w, h, r, 500, ['#6c6252', '#44423e'], 3, .35) })
  // Galvanised strapping nailed round a crate.
  into('band', (w, h) => { c.fillStyle = '#8f928e'; c.fillRect(0, 0, w, h); speckle(c, w, h, r, 500, ['#c2c5c0', '#5e605c', '#7a4a26'], 3, .4); for (let x = 16; x < w; x += 42) { c.fillStyle = '#3c3a36'; c.beginPath(); c.arc(x, h / 2, 4, 0, 6.3); c.fill(); c.fillStyle = 'rgba(122,70,32,.5)'; c.fillRect(x - 3, h / 2, 6, 14) } })
  // The barrow's toe plate: paint long gone, polished bright in the middle by loads, rust round the edge.
  into('plate', (w, h) => {
    c.fillStyle = '#6a625a'; c.fillRect(0, 0, w, h)
    speckle(c, w, h, r, 1600, ['#8a4e2a', '#3c342c', '#a9a7a0'], 3, .4)
    for (let i = 0; i < 120; i++) { c.strokeStyle = 'rgba(206,206,200,' + (.15 + r() * .35) + ')'; c.lineWidth = .6 + r(); const x = r() * w, y = h * .2 + r() * h * .6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 20, y + 20 + r() * 50); c.stroke() }
  })
  // Rubber hand grips.
  into('grip', (w, h) => { c.fillStyle = '#1c1b1a'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 7) { c.fillStyle = '#3a3836'; c.fillRect(x, 0, 3, h) } speckle(c, w, h, r, 200, ['#6c6252'], 3, .3) })
}

function make() {
  const map = canvasMap(1024, 1024, paint, true)
  withBrush(map, () => paint((map.image as HTMLCanvasElement).getContext('2d')!))
  // Ice: clear at the faces with a milky core of trapped air, and the saw's lines.
  const ice = canvasMap(256, 256, c => {
    const r = seeded(631)
    c.fillStyle = '#cfe0e4'; c.fillRect(0, 0, 256, 256)
    const core = c.createRadialGradient(128, 128, 10, 128, 128, 130); core.addColorStop(0, 'rgba(250,253,254,.95)'); core.addColorStop(.6, 'rgba(236,244,246,.5)'); core.addColorStop(1, 'rgba(180,206,212,0)')
    c.fillStyle = core; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) { c.strokeStyle = 'rgba(255,255,255,' + (.1 + r() * .3) + ')'; c.lineWidth = .5 + r(); const x = r() * 256; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (r() - .5) * 14, 256); c.stroke() }
    for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .7; let x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - .5) * 50; y += (r() - .5) * 50; c.lineTo(x, y) } c.stroke() }
  })
  // The melt on the paving: a dark wet patch with a ragged edge, running toward the kerb (down the picture).
  const wet = canvasMap(256, 256, c => {
    const r = seeded(641)
    c.clearRect(0, 0, 256, 256)
    // Under the sack, then spreading sideways along the paving joints on its way to the kerb.
    for (let i = 0; i < 70; i++) {
      const down = r(), wide = 66 + down * 40, x = 128 + (r() - .5) * 2 * wide, y = 60 + down * 160, rad = 16 + r() * 30, g = c.createRadialGradient(x, y, 1, x, y, rad)
      g.addColorStop(0, 'rgba(22,20,18,.42)'); g.addColorStop(.6, 'rgba(22,20,18,.3)'); g.addColorStop(1, 'rgba(22,20,18,0)')
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
  })
  return {
    goods: new T.MeshStandardMaterial({ name: 'kerb-goods', map, roughness: .86, side: T.DoubleSide, alphaTest: .5 }),
    gloss: new T.MeshStandardMaterial({ name: 'kerb-gloss', map, roughness: .16, metalness: .05, side: T.DoubleSide }),
    ice: new T.MeshStandardMaterial({ name: 'kerb-ice', map: ice, roughness: .06, metalness: 0, transparent: true, opacity: .8, color: '#e6f2f6' }),
    wet: new T.MeshStandardMaterial({ name: 'kerb-wet', map: wet, roughness: .12, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  }
}
let made: ReturnType<typeof make> | null = null
export const kerbSkins = () => made ??= make()
