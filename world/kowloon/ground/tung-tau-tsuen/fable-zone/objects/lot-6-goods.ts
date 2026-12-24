import * as T from 'three'
import { seeded, type Rect } from './lot-5-kit'
import { brush, chips, letteredMap, mottle, runs, specks, type Ctx } from './lot-5-paint'

// Everything lettered, printed or heaped in lot 6's rice and oil shop, on one 1024 map. The shop, its name
// (Kwong Yik Lung Rice Shop), the sack and tin brands and all prices are invented; no record names this lot's trade.
// The words keep to the characters cut into the SignBrushEstate font.
export const GOODS = {
  board: [0, 0, 640, 160] as Rect,
  pillar: [640, 0, 128, 448] as Rect,
  sackA: [768, 0, 256, 320] as Rect,
  sackB: [768, 320, 256, 320] as Rect,
  jute: [0, 160, 256, 256] as Rect,
  rice: [256, 160, 256, 256] as Rect,
  shrine: [512, 160, 128, 128] as Rect,
  abacus: [512, 288, 128, 128] as Rect,
  tinA: [0, 416, 256, 256] as Rect,
  tinB: [256, 416, 256, 256] as Rect,
  tags: [512, 448, 256, 96] as Rect,
  labels: [512, 544, 256, 96] as Rect,
  calendar: [0, 672, 256, 352] as Rect,
  prices: [256, 672, 256, 352] as Rect,
  woven: [512, 640, 256, 256] as Rect,
  tinplate: [768, 640, 256, 256] as Rect,
  beans: [512, 896, 256, 128] as Rect,
  dial: [768, 896, 128, 128] as Rect,
}
export const tagAt = (i: number): Rect => [GOODS.tags[0] + (i % 4) * 64, GOODS.tags[1], 64, 96]
export const labelAt = (i: number): Rect => [GOODS.labels[0] + (i % 4) * 64, GOODS.labels[1], 64, 96]

const ink = '#1a1714', red = '#a3231c'

// Coarse cloth: crossing threads, each a little lighter or darker than the last.
function weave(c: Ctx, rect: Rect, ground: string, seed: number, pitch: number, strength: number) {
  const [x, y, w, h] = rect, r = seeded(seed)
  c.fillStyle = ground; c.fillRect(x, y, w, h)
  for (let i = 0; i < w; i += pitch) { c.fillStyle = 'rgba(0,0,0,' + r() * strength + ')'; c.fillRect(x + i, y, pitch * .55, h) }
  for (let j = 0; j < h; j += pitch) { c.fillStyle = 'rgba(255,255,255,' + r() * strength + ')'; c.fillRect(x, y + j, w, pitch * .45); c.fillStyle = 'rgba(0,0,0,' + r() * strength * .8 + ')'; c.fillRect(x, y + j + pitch * .5, w, pitch * .4) }
}

function paint(c: Ctx) {
  const r = seeded(606)
  c.fillStyle = '#77736a'; c.fillRect(0, 0, 1024, 1024)
  // The shop board: gilt characters on black lacquer in a red frame, read right to left, goods named at the ends.
  {
    const b = GOODS.board
    c.fillStyle = '#7d1d17'; c.fillRect(...b)
    c.fillStyle = '#15120f'; c.fillRect(b[0] + 12, b[1] + 12, b[2] - 24, b[3] - 24)
    brush(c, '\u{884c}\u{7c73}\u{9686}\u{76ca}\u{5ee3}', b[0] + 320, b[1] + 80, 98, '#d6b25a', false, 1.08, 3)
    brush(c, '\u{98df}\u{6cb9}', b[0] + 594, b[1] + 80, 34, '#d9cfa8', true, 1.25, 4)
    brush(c, '\u{96dc}\u{8ca8}', b[0] + 46, b[1] + 80, 34, '#d9cfa8', true, 1.25, 5)
    mottle(c, b, 1, 10, 16, 4, .2)
    specks(c, b, 2, 240, ['rgba(200,190,160,.2)', 'rgba(0,0,0,.3)'], .5, 2)
    runs(c, b, 3, 40, 'rgba(170,160,130,.22)', 130, 4)
    chips(c, b, 4, 16, '#5a4a36', 'rgba(220,200,150,.3)', 6)
  }
  // Painted down the pier: "fine rice, cooking oil", red on whitewash.
  {
    const b = GOODS.pillar
    c.fillStyle = '#ddd7c6'; c.fillRect(...b)
    brush(c, '\u{975a}\u{7c73}\u{98df}\u{6cb9}', b[0] + 64, b[1] + 224, 88, red, true, 1.16, 7)
    mottle(c, b, 5, 16, 24, 3, .2)
    runs(c, b, 6, 30, 'rgba(60,52,38,.5)', 320, 6)
    chips(c, b, 7, 26, '#a39c88', 'rgba(255,255,255,.3)', 9)
  }
  // Printed sack faces. A: jute with "Thai fragrant rice" and a ring. B: white woven plastic, "Golden Dragon rice".
  {
    weave(c, GOODS.sackA, '#b59b68', 11, 4, .22)
    const [x, y] = GOODS.sackA
    c.strokeStyle = '#2f5a3c'; c.lineWidth = 9; c.beginPath(); c.arc(x + 128, y + 122, 74, 0, 7); c.stroke()
    brush(c, '\u{6cf0}', x + 128, y + 122, 92, '#2f5a3c', false, 1, 8)
    brush(c, '\u{9999}\u{7c73}', x + 128, y + 246, 64, '#8f2a22', false, 1.2, 9)
    c.fillStyle = '#2f5a3c'; c.font = '700 20px Georgia, serif'; c.textAlign = 'center'; c.fillText('100 KG  NET', x + 128, y + 304)
    mottle(c, GOODS.sackA, 12, 14, 26, 3, .25)
    weave(c, GOODS.sackB, '#dcd9cc', 13, 3, .14)
    const [bx, by] = GOODS.sackB
    c.fillStyle = '#2f4f9a'; c.fillRect(bx, by + 18, 256, 16); c.fillRect(bx, by + 286, 256, 16)
    brush(c, '\u{91d1}\u{9f8d}', bx + 128, by + 112, 88, '#b3261e', false, 1.1, 10)
    brush(c, '\u{9999}\u{7c73}', bx + 128, by + 210, 60, '#2f4f9a', false, 1.3, 11)
    c.fillStyle = '#2f4f9a'; c.font = '700 20px Georgia, serif'; c.textAlign = 'center'; c.fillText('50 KG', bx + 128, by + 268)
    mottle(c, GOODS.sackB, 14, 10, 24, 3, .15)
    specks(c, GOODS.sackB, 15, 60, ['rgba(70,60,44,.25)'], 2, 9)
  }
  weave(c, GOODS.jute, '#a98f5e', 16, 4, .26)
  mottle(c, GOODS.jute, 17, 16, 30, 3, .25)
  weave(c, GOODS.woven, '#d6d3c6', 18, 3, .15)
  mottle(c, GOODS.woven, 19, 10, 26, 3, .15)
  specks(c, GOODS.woven, 20, 40, ['rgba(70,60,44,.22)'], 2, 10)
  // Milled rice: thousands of long grains lying every way, a few broken or grey.
  {
    const [x, y, w, h] = GOODS.rice
    c.fillStyle = '#cfc8b2'; c.fillRect(x, y, w, h)
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
    for (let i = 0; i < 9000; i++) {
      const shade = 214 + r() * 38
      c.fillStyle = r() < .03 ? '#a8a08a' : 'rgb(' + shade + ',' + (shade - 3) + ',' + (shade - 16) + ')'
      c.beginPath(); c.ellipse(x + r() * w, y + r() * h, 3.3, 1.15, r() * 3.2, 0, 7); c.fill()
    }
    c.restore()
    mottle(c, GOODS.rice, 21, 8, 16, 5, .2)
  }
  // Dried beans for the smaller tubs: red and green, rounder.
  {
    const [x, y, w, h] = GOODS.beans
    for (const [k, base] of ['#6a2a22', '#55683a'].entries()) {
      c.fillStyle = base; c.fillRect(x + k * 128, y, 128, h)
      c.save(); c.beginPath(); c.rect(x + k * 128, y, 128, h); c.clip()
      for (let i = 0; i < 1500; i++) {
        const lift = r() * 50
        c.fillStyle = k ? 'rgb(' + (96 + lift) + ',' + (120 + lift) + ',' + (60 + lift * .6) + ')' : 'rgb(' + (120 + lift) + ',' + (40 + lift * .5) + ',' + (34 + lift * .4) + ')'
        c.beginPath(); c.ellipse(x + k * 128 + r() * 128, y + r() * h, 3.4, 2.4, r() * 3, 0, 7); c.fill()
      }
      c.restore()
    }
  }
  // The earth god's shrine at the foot of the wall: red board, gilt "fortune", an orange glow.
  {
    const b = GOODS.shrine
    c.fillStyle = '#a3231c'; c.fillRect(...b)
    c.strokeStyle = '#d6b25a'; c.lineWidth = 4; c.strokeRect(b[0] + 8, b[1] + 8, 112, 112)
    brush(c, '\u{798f}', b[0] + 64, b[1] + 64, 78, '#d9bb62', false, 1, 12)
    mottle(c, b, 22, 12, 22, 3, .3)
    runs(c, b, 23, 12, 'rgba(30,20,14,.6)', 80, 5)
  }
  // An abacus from above: dark frame, rods, rows of beads.
  {
    const [x, y] = GOODS.abacus
    c.fillStyle = '#3a2416'; c.fillRect(x, y, 128, 128)
    c.fillStyle = '#6a4a2c'; c.fillRect(x + 8, y + 8, 112, 112)
    c.fillStyle = '#3a2416'; c.fillRect(x + 8, y + 40, 112, 6)
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#c9b88a'; c.fillRect(x + 17 + i * 12, y + 8, 2, 112)
      c.fillStyle = '#1e1612'
      for (const row of [14 + (i % 2) * 8, 26 + (i % 3 === 0 ? 2 : 0), 54 + (i % 3) * 5, 68 + (i % 3) * 5, 96, 108])
        { c.beginPath(); c.ellipse(x + 18 + i * 12, y + row, 5.2, 4, 0, 0, 7); c.fill() }
    }
  }
  // Oil tin faces. A: red and gold "peanut oil" with a flower. B: green and cream "bean oil".
  for (const [k, rect] of [GOODS.tinA, GOODS.tinB].entries()) {
    const [x, y] = rect
    c.fillStyle = k ? '#2f6a4a' : '#b3261e'; c.fillRect(x, y, 256, 256)
    c.fillStyle = k ? '#e6dfc0' : '#e3bf4f'
    c.beginPath(); c.ellipse(x + 128, y + 96, 96, 70, 0, 0, 7); c.fill()
    for (let p = 0; p < 6; p++) {
      c.fillStyle = k ? '#2f6a4a' : '#b3261e'
      c.beginPath(); c.ellipse(x + 128 + Math.cos(p * 1.05) * 30, y + 60 + Math.sin(p * 1.05) * 18, 13, 7, p * 1.05, 0, 7); c.fill()
    }
    brush(c, k ? '\u{8c46}\u{6cb9}' : '\u{82b1}\u{751f}\u{6cb9}', x + 128, y + 116, k ? 62 : 52, ink, false, 1.08, 14 + k)
    brush(c, k ? '\u{6c38}\u{76db}' : '\u{91d1}\u{82b1}', x + 128, y + 206, 46, k ? '#e6dfc0' : '#e3bf4f', false, 1.5, 16 + k)
    c.strokeStyle = k ? '#e6dfc0' : '#e3bf4f'; c.lineWidth = 5; c.strokeRect(x + 10, y + 10, 236, 236)
    mottle(c, rect, 24 + k, 10, 18, 3, .2)
    chips(c, rect, 26 + k, 20, '#7a4a2a', 'rgba(230,230,220,.5)', 7)
    runs(c, rect, 28 + k, 14, 'rgba(60,40,24,.5)', 120, 5)
  }
  // Bare tinplate for the tins' other sides and tops: pale lacquered tin that takes the light in upright bands,
  // each side pressed with a sunk panel and a cross to stiffen it, solder at the seams and rust at the folds.
  {
    const b = GOODS.tinplate, [x, y, w, h] = b
    const sheen = c.createLinearGradient(x, 0, x + w, 0)
    for (const [at, tone] of [[0, '#8f8a6e'], [.12, '#cfc9a4'], [.3, '#a9a482'], [.52, '#e0dab6'], [.7, '#9c9776'], [.88, '#c6c09c'], [1, '#8a8568']] as const) sheen.addColorStop(at, tone)
    c.fillStyle = sheen; c.fillRect(x, y, w, h)
    mottle(c, b, 30, 10, 26, 4, .12, 4)
    // The pressed panel: a lit edge above and at the left, a shaded one below and at the right, and the cross.
    for (const [dx, dy, tone] of [[0, 0, 'rgba(40,34,16,.4)'], [2, 2, 'rgba(255,250,220,.4)']] as const) { c.strokeStyle = tone; c.lineWidth = 2; c.strokeRect(x + 26 + dx, y + 26 + dy, w - 52, h - 52); c.beginPath(); c.moveTo(x + 26 + dx, y + 26 + dy); c.lineTo(x + w - 26 + dx, y + h - 26 + dy); c.moveTo(x + w - 26 + dx, y + 26 + dy); c.lineTo(x + 26 + dx, y + h - 26 + dy); c.stroke() }
    for (const j of [8, 246]) { c.fillStyle = 'rgba(60,50,30,.45)'; c.fillRect(x, y + j, w, 3); c.fillStyle = 'rgba(255,248,214,.35)'; c.fillRect(x, y + j + 3, w, 2) }
    chips(c, b, 31, 16, '#6a3a1e', 'rgba(240,230,190,.3)', 6)
    runs(c, b, 32, 10, 'rgba(96,52,24,.45)', 90, 4)
  }
  // Price tickets stuck in the rice on slips of bamboo: red brush on card. "Per catty" and the price.
  ;['2.40', '2.80', '3.20', '1.90'].forEach((price, i) => {
    const [x, y] = tagAt(i)
    c.fillStyle = ['#e6dfc8', '#e9d9a8', '#e6dfc8', '#dcd6c4'][i]; c.fillRect(x, y, 64, 96)
    brush(c, '\u{6bcf}\u{65a4}', x + 32, y + 22, 22, ink, false, 1.1, 20 + i)
    c.fillStyle = red; c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(price, x + 32, y + 56)
    brush(c, '\u{5143}', x + 32, y + 82, 18, red, false, 1, 24 + i)
    mottle(c, [x, y, 64, 96], 34 + i, 10, 16, 2, .3)
  })
  // Bottle labels: soy, vinegar, sesame oil, wine (told apart by colour; lettering is the shop's own brush).
  ;['\u{8c46}\u{6cb9}', '\u{7c73}\u{9152}', '\u{82b1}\u{751f}', '\u{9999}\u{6cb9}'].forEach((name, i) => {
    const [x, y] = labelAt(i)
    c.fillStyle = ['#e3c96a', '#e6e0d0', '#c9543a', '#d9c9a0'][i]; c.fillRect(x, y, 64, 96)
    c.strokeStyle = ['#7a2a1c', '#2f4f9a', '#e9d9a0', '#3a5a34'][i]; c.lineWidth = 4; c.strokeRect(x + 5, y + 5, 54, 86)
    brush(c, name, x + 32, y + 48, 30, i === 2 ? '#f0e6c0' : ink, true, 1.1, 30 + i)
    mottle(c, [x, y, 64, 96], 38 + i, 8, 14, 2, .3)
  })
  // A grocer's tear-off calendar, and the price list chalked on a blackboard.
  {
    const [x, y, w, h] = GOODS.calendar
    c.fillStyle = '#b3261e'; c.fillRect(x, y, w, h)
    brush(c, '\u{798f}', x + 128, y + 64, 84, '#e3bf4f', false, 1, 40)
    c.fillStyle = '#efe9d8'; c.fillRect(x + 30, y + 128, 196, 206)
    c.fillStyle = '#2f6a4a'; c.font = '700 124px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('17', x + 128, y + 244)
    c.fillStyle = ink; c.font = '700 20px Georgia, serif'; c.fillText('1989   OCT', x + 128, y + 152)
    mottle(c, GOODS.calendar, 42, 10, 18, 3, .2)
    const [px, py, pw, ph] = GOODS.prices
    c.fillStyle = '#6a4a2c'; c.fillRect(px, py, pw, ph)
    c.fillStyle = '#1c211e'; c.fillRect(px + 10, py + 10, pw - 20, ph - 20)
    ;[['\u{9999}\u{7c73}', '3.20'], ['\u{975a}\u{7c73}', '2.80'], ['\u{82b1}\u{751f}\u{6cb9}', '9.50'], ['\u{8c46}\u{6cb9}', '7.00'], ['\u{7cd6}', '2.20']].forEach(([name, price], i) => {
      brush(c, name, px + 78, py + 52 + i * 62, 40, 'rgba(232,230,220,.88)', false, 1.05, 44 + i)
      c.fillStyle = 'rgba(232,230,220,.85)'; c.font = '700 34px "Segoe Print", "Comic Sans MS", cursive'; c.textAlign = 'center'; c.fillText(price, px + 190, py + 54 + i * 62)
    })
    mottle(c, GOODS.prices, 50, 14, 20, 3)
    specks(c, GOODS.prices, 51, 200, ['rgba(220,220,210,.18)'], 1, 7)
  }
  // The dial of the platform scale on the counter.
  {
    const [x, y] = GOODS.dial
    c.fillStyle = '#3d6a5a'; c.fillRect(x, y, 128, 128)
    c.fillStyle = '#ece6d2'; c.beginPath(); c.arc(x + 64, y + 64, 56, 0, 7); c.fill()
    c.fillStyle = ink
    for (let i = 0; i < 40; i++) { c.save(); c.translate(x + 64, y + 64); c.rotate(i / 20 * Math.PI); c.fillRect(-.7, -54, 1.4, i % 5 ? 6 : 12); c.restore() }
    c.save(); c.translate(x + 64, y + 64); c.rotate(.9); c.fillStyle = red; c.fillRect(-1.5, -50, 3, 60); c.restore()
    c.fillStyle = ink; c.beginPath(); c.arc(x + 64, y + 64, 5, 0, 7); c.fill()
    c.font = '700 11px Georgia, serif'; c.textAlign = 'center'; c.fillText('10 KG', x + 64, y + 92)
  }
}

let made: T.MeshStandardMaterial | undefined
export function goods() {
  if (made) return made
  made = new T.MeshStandardMaterial({ map: letteredMap(1024, paint), roughness: .78, vertexColors: true })
  made.name = 'lot6-goods'
  return made
}
