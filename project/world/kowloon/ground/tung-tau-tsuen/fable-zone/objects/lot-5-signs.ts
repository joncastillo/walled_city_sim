import * as T from 'three'
import type { Rect } from './lot-5-kit'
import { brush, chips, letteredMap, mottle, runs, specks, type Ctx } from './lot-5-paint'

// Everything lettered or pictured on lot 5, on one 1024 map. All names and numbers here are invented: no record
// says who traded in this lot. The words keep to the characters cut into the SignBrushEstate font.
// Tai Cheong Watches (name board), "watches and clocks repaired" (hanging board), Tai On Lau (the building's name).
export const SIGN = {
  board: [0, 0, 640, 160] as Rect,
  hanging: [640, 0, 128, 448] as Rect,
  clockRound: [768, 0, 256, 256] as Rect,
  clockSquare: [768, 256, 256, 256] as Rect,
  lintel: [0, 160, 384, 96] as Rect,
  counter: [384, 160, 256, 96] as Rect,
  tray: [0, 256, 384, 192] as Rect,
  straps: [384, 256, 256, 192] as Rect,
  boxes: [0, 448, 512, 256] as Rect,
  notices: [512, 448, 256, 256] as Rect,
  meters: [768, 512, 256, 128] as Rect,
  number: [768, 640, 128, 64] as Rect,
  alarm: [0, 704, 512, 128] as Rect,
  poster: [512, 704, 256, 320] as Rect,
  calendar: [768, 704, 256, 320] as Rect,
  tools: [0, 832, 512, 192] as Rect,
}
// One letter box front out of the eight on the map.
export const boxFront = (i: number): Rect => [SIGN.boxes[0] + (i % 4) * 128, SIGN.boxes[1] + Math.floor(i / 4) % 2 * 128, 128, 128]
export const noticeAt = (i: number): Rect => [SIGN.notices[0] + (i % 2) * 128, SIGN.notices[1], 128, 256]
export const alarmFace = (i: number): Rect => [SIGN.alarm[0] + (i % 4) * 128, SIGN.alarm[1], 128, 128]

const ink = '#1a1714', red = '#a3231c', paper = '#e6dfcc'

// A clock face: numerals or batons, hands at a set time, a maker's line, yellowed paper.
function clockFace(c: Ctx, rect: Rect, round: boolean, hour: number, minute: number, ground = '#ece6d2') {
  const [x, y, w] = rect, mid = w / 2
  c.save(); c.translate(x + mid, y + mid)
  c.fillStyle = round ? '#3a2a1c' : '#6a5034'; c.fillRect(-mid, -mid, w, w)
  c.fillStyle = ground
  c.beginPath(); if (round) c.arc(0, 0, mid * .9, 0, 7); else c.rect(-mid * .82, -mid * .82, mid * 1.64, mid * 1.64); c.fill()
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + w * .11 + 'px Georgia, serif'
  for (let i = 1; i <= 12; i++) {
    const a = i / 6 * Math.PI, reach = mid * (round ? .72 : .66)
    if (round || i % 3 === 0) c.fillText(String(i), Math.sin(a) * reach, -Math.cos(a) * reach)
    else { c.save(); c.rotate(a); c.fillRect(-w * .008, -reach - w * .03, w * .016, w * .06); c.restore() }
  }
  for (let i = 0; i < 60; i++) { c.save(); c.rotate(i / 30 * Math.PI); c.fillRect(-.6, -mid * .86, 1.2, i % 5 ? w * .014 : w * .03); c.restore() }
  const hand = (turn: number, long: number, wide: number) => { c.save(); c.rotate(turn); c.fillRect(-wide / 2, -long, wide, long * 1.15); c.restore() }
  hand((hour + minute / 60) / 6 * Math.PI, mid * .42, w * .028)
  hand(minute / 30 * Math.PI, mid * .66, w * .018)
  c.fillStyle = red; hand(2.3, mid * .7, w * .006)
  c.fillStyle = ink; c.beginPath(); c.arc(0, 0, w * .024, 0, 7); c.fill()
  c.font = '600 ' + w * .045 + 'px Georgia, serif'; c.fillText('QUARTZ', 0, mid * .32)
  c.restore()
}

function paint(c: Ctx) {
  c.fillStyle = '#77736a'; c.fillRect(0, 0, 1024, 1024)
  // Name board: black brush on white paint, read right to left as boards were, red rule and the trade in small.
  {
    const r = SIGN.board
    c.fillStyle = '#e9e4d6'; c.fillRect(...r)
    c.strokeStyle = red; c.lineWidth = 5; c.strokeRect(r[0] + 9, r[1] + 9, r[2] - 18, r[3] - 18)
    brush(c, '\u{9336}\u{9418}\u{660c}\u{6cf0}', r[0] + 330, r[1] + 80, 118, ink, false, 1.16, 3)
    brush(c, '\u{4fee}\u{7406}', r[0] + 590, r[1] + 80, 44, red, true, 1.2, 5)
    brush(c, '\u{96fb}\u{9418}', r[0] + 48, r[1] + 80, 44, red, true, 1.2, 6)
    mottle(c, r, 1, 10, 18, 4, .2)
    runs(c, r, 2, 46, 'rgba(70,56,36,.5)', 120, 5)
    chips(c, r, 3, 14, '#8a8676', 'rgba(255,255,255,.5)', 6)
  }
  // Hanging board, the same both sides: red characters down a white ground.
  {
    const r = SIGN.hanging
    c.fillStyle = '#e7e2d2'; c.fillRect(...r)
    c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(r[0] + 7, r[1] + 7, r[2] - 14, r[3] - 14)
    brush(c, '\u{4fee}\u{7406}\u{9418}\u{9336}', r[0] + 64, r[1] + 224, 92, red, true, 1.12, 8)
    mottle(c, r, 4, 10, 18, 3, .2)
    runs(c, r, 5, 30, 'rgba(80,60,36,.55)', 300, 5)
    runs(c, r, 6, 8, 'rgba(122,62,24,.7)', 200, 4)
  }
  clockFace(c, SIGN.clockRound, true, 10, 9)
  clockFace(c, SIGN.clockSquare, false, 3, 41, '#e2d9b8')
  mottle(c, SIGN.clockRound, 7, 6, 10, 3, .3); mottle(c, SIGN.clockSquare, 8, 6, 12, 3, .3)
  // The building's name over the stair, red on cream, painted straight on the render.
  {
    const r = SIGN.lintel
    c.fillStyle = '#cfc6ac'; c.fillRect(...r)
    brush(c, '\u{6a13}\u{5b89}\u{6cf0}', r[0] + 192, r[1] + 50, 70, '#8f2a22', false, 1.35, 9)
    mottle(c, r, 9, 18, 26, 4, .2)
    runs(c, r, 10, 40, 'rgba(50,44,34,.5)', 90, 5)
    chips(c, r, 11, 30, '#a39c88', 'rgba(255,255,255,.25)', 7)
  }
  // The counter front: a hand-lettered panel. "Cheap, fine, true" above "watches repaired".
  {
    const r = SIGN.counter
    c.fillStyle = '#2f5f58'; c.fillRect(...r)
    brush(c, '\u{5e73}\u{975a}\u{6b63}', r[0] + 128, r[1] + 30, 40, '#e9d98a', false, 1.5, 12)
    brush(c, '\u{4fee}\u{7406}\u{9418}\u{9336}', r[0] + 128, r[1] + 70, 30, '#e8e2cf', false, 1.5, 13)
    mottle(c, r, 12, 14, 22, 4)
    chips(c, r, 13, 40, '#6b4a30', 'rgba(220,230,220,.4)', 7)
    runs(c, [r[0], r[1] + 50, r[2], r[3] - 50], 14, 30, 'rgba(30,26,20,.6)', 46, 6)
  }
  // The tray under the counter glass: watches in rows on dark green baize, each with a price ticket.
  {
    const [x, y, w, h] = SIGN.tray
    c.fillStyle = '#23382f'; c.fillRect(x, y, w, h)
    mottle(c, SIGN.tray, 15, 16, 14, 6)
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
      const px = x + 26 + i * 47, py = y + 34 + row * 62, gold = (i + row) % 3 === 0, dark = (i * 3 + row) % 5 === 0
      c.fillStyle = (i + row) % 4 === 1 ? '#3c2a1c' : gold ? '#b89a4a' : '#b4b6b4'
      c.fillRect(px - 7, py - 28, 14, 56)
      for (let k = -26; k < 28; k += 5) { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px - 7, py + k, 14, 1) }
      c.fillStyle = gold ? '#d8bc68' : '#d9dbd8'; c.beginPath(); c.arc(px, py, 13, 0, 7); c.fill()
      c.fillStyle = dark ? '#1c2430' : '#f1ede0'; c.beginPath(); c.arc(px, py, 10, 0, 7); c.fill()
      c.strokeStyle = dark ? '#e8e8e0' : '#22201c'; c.lineWidth = 1.2
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + 4, py - 5); c.moveTo(px, py); c.lineTo(px - 6, py + 2); c.stroke()
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(px - 4, py - 4, 3, 0, 7); c.fill()
      c.fillStyle = '#e9e2c6'; c.fillRect(px - 9, py + 31, 18, 8)
    }
  }
  // Straps on a card: leather and steel, hung in a row.
  {
    const [x, y, w, h] = SIGN.straps
    c.fillStyle = '#d9d2bc'; c.fillRect(x, y, w, h)
    mottle(c, SIGN.straps, 16, 10, 16, 3, .3)
    for (let i = 0; i < 12; i++) {
      const px = x + 14 + i * 20
      c.fillStyle = ['#3a2416', '#161412', '#6a3a20', '#9a9c9a', '#2c1c12', '#b89a4a'][i % 6]
      c.fillRect(px, y + 22 + (i % 3) * 5, 12, 150 - (i % 4) * 9)
      c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(px + 2, y + 22, 2, 150)
      c.fillStyle = '#c9c6ba'; c.fillRect(px - 1, y + 20 + (i % 3) * 5, 14, 7)
    }
    c.fillStyle = red; c.font = '700 14px Georgia, serif'; c.fillText('BANDS  $5 - $25', x + 60, y + 14)
  }
  // Eight letter box fronts, each owner's own paint: flap slot, lock, the floor and flat in brush or stencil.
  {
    const floors = ['\u{4e94}\u{6a13}', '\u{4e5d}\u{6a13}', '3/F  A', '7 \u{6a13}', '\u{767e}\u{8a18}', '2 \u{6a13} B', '\u{9806}\u{8a18}', '6/F']
    const paints = ['#6f8f7c', '#b3aa90', '#8f3f34', '#5c7896', '#9a9a92', '#3f5a48', '#c7b57a', '#6b6258']
    for (let i = 0; i < 8; i++) {
      const rect = boxFront(i), [x, y] = rect
      c.fillStyle = paints[i]; c.fillRect(x, y, 128, 128)
      mottle(c, rect, 20 + i, 14, 22, 3, .15)
      chips(c, rect, 30 + i, 12 + i % 5 * 5, '#5a3320', 'rgba(255,255,255,.3)', 8)
      runs(c, rect, 40 + i, 10, 'rgba(96,52,24,.6)', 90, 4)
      c.fillStyle = '#0e0d0c'; c.fillRect(x + 22, y + 26, 84, 9)
      c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 22, y + 36, 84, 2)
      c.fillStyle = '#8f8a78'; c.beginPath(); c.arc(x + 64, y + 104, 6, 0, 7); c.fill()
      c.fillStyle = '#1c1a18'; c.fillRect(x + 63, y + 100, 2, 8)
      if (i % 4 === 2 || i === 7) { c.fillStyle = '#e8e2d0'; c.font = '700 26px Georgia, serif'; c.textAlign = 'center'; c.fillText(floors[i], x + 64, y + 76) }
      else if (i === 5) { c.fillStyle = '#e4dcc4'; c.fillRect(x + 20, y + 52, 88, 34); brush(c, floors[i], x + 64, y + 69, 24, ink, false, .8, i) }
      else brush(c, floors[i], x + 64, y + 68, 34, i === 1 || i === 6 ? '#7a1f18' : '#ece6d4', false, 1.1, i)
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, 125, 125)
    }
  }
  // Two paper notices pasted by the stair: "water and electric repairs" in red paper, "haircut five dollars" on white.
  {
    const [a, b] = [noticeAt(0), noticeAt(1)]
    c.fillStyle = '#b5372c'; c.fillRect(...a)
    brush(c, '\u{4fee}\u{7406}\u{6c34}\u{96fb}', a[0] + 64, a[1] + 104, 46, '#1c1612', true, 1.05, 21)
    c.fillStyle = '#1c1612'; c.font = '700 17px Georgia, serif'; c.textAlign = 'center'; c.fillText('3-829 114', a[0] + 64, a[1] + 228)
    c.fillStyle = paper; c.fillRect(...b)
    brush(c, '\u{7406}\u{9aee}', b[0] + 64, b[1] + 70, 56, ink, true, 1.1, 22)
    brush(c, '\u{4e94}\u{5143}', b[0] + 64, b[1] + 190, 44, red, true, 1.1, 23)
    for (const rect of [a, b]) { mottle(c, rect, rect[0], 12, 26, 3, .3); runs(c, rect, rect[0] + 1, 14, 'rgba(60,50,30,.5)', 200, 5); chips(c, rect, rect[0] + 2, 6, '#9a9484', 'rgba(255,255,255,.4)', 10) }
  }
  // Two electricity meters: black case, a window on the dials, the company's plate.
  for (let i = 0; i < 2; i++) {
    const x = SIGN.meters[0] + i * 128, y = SIGN.meters[1]
    c.fillStyle = '#1b1a18'; c.fillRect(x, y, 128, 128)
    c.fillStyle = '#cfc8b0'; c.fillRect(x + 22, y + 18, 84, 56)
    c.fillStyle = ink; c.font = '700 15px "Courier New", monospace'; c.textAlign = 'center'; c.fillText(i ? '0 4 7 1 9' : '1 2 8 6 3', x + 64, y + 40)
    c.fillRect(x + 28, y + 52, 72, 3); c.fillStyle = red; c.fillRect(x + 60 + i * 12, y + 50, 10, 7)
    c.fillStyle = '#8f8a78'; c.fillRect(x + 34, y + 88, 60, 20)
    mottle(c, [x, y, 128, 128], 50 + i, 10, 12, 3)
    specks(c, [x, y, 128, 128], 52 + i, 60, ['rgba(160,150,130,.35)'], .5, 2)
  }
  // A blue enamel number plate.
  {
    const r = SIGN.number
    c.fillStyle = '#23457c'; c.fillRect(...r)
    c.strokeStyle = '#e8e6dc'; c.lineWidth = 3; c.strokeRect(r[0] + 5, r[1] + 5, r[2] - 10, r[3] - 10)
    c.fillStyle = '#eeece2'; c.font = '700 40px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('58', r[0] + 64, r[1] + 34)
    chips(c, r, 60, 9, '#2a1c14', 'rgba(120,70,40,.8)', 6)
  }
  for (let i = 0; i < 4; i++) clockFace(c, alarmFace(i), true, [7, 1, 4, 11][i], [22, 50, 5, 36][i], ['#e9e4d0', '#d9e2e0', '#f0e6c0', '#e4e0d8'][i])
  // A watch maker's poster (no real maker named) and a 1989 tear-off calendar.
  {
    const [x, y, w, h] = SIGN.poster
    c.fillStyle = '#2c3f66'; c.fillRect(x, y, w, h)
    c.fillStyle = '#d9c68a'; c.beginPath(); c.arc(x + 128, y + 130, 74, 0, 7); c.fill()
    c.fillStyle = '#f0ece0'; c.beginPath(); c.arc(x + 128, y + 130, 60, 0, 7); c.fill()
    c.fillStyle = '#b4b6b4'; c.fillRect(x + 100, y + 14, 56, 50); c.fillRect(x + 100, y + 196, 56, 60)
    c.strokeStyle = ink; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 128, y + 130); c.lineTo(x + 150, y + 96); c.moveTo(x + 128, y + 130); c.lineTo(x + 92, y + 138); c.stroke()
    brush(c, '\u{9f8d}\u{9336}', x + 128, y + 286, 44, '#ecdca0', false, 1.3, 31)
    mottle(c, SIGN.poster, 61, 12, 24, 3, .2)
    const [cx, cy, cw, ch] = SIGN.calendar
    c.fillStyle = '#b3261e'; c.fillRect(cx, cy, cw, ch)
    brush(c, '\u{798f}', cx + 128, cy + 62, 84, '#e9c85a', false, 1, 32)
    c.fillStyle = '#efe9d8'; c.fillRect(cx + 34, cy + 122, 188, 184)
    c.fillStyle = ink; c.font = '700 110px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('17', cx + 128, cy + 222)
    c.font = '700 20px Georgia, serif'; c.fillText('1989   OCT', cx + 128, cy + 146)
    mottle(c, SIGN.calendar, 62, 10, 18, 3, .2)
  }
  // The bench top seen from above: tweezers, drivers, a loupe, case backs and a movement on a paper mat.
  {
    const [x, y, w, h] = SIGN.tools
    c.fillStyle = '#6a5238'; c.fillRect(x, y, w, h)
    mottle(c, SIGN.tools, 63, 16, 30, 4, .3, 5)
    c.fillStyle = '#d6d0ba'; c.fillRect(x + 150, y + 30, 210, 130)
    for (let i = 0; i < 7; i++) { c.fillStyle = ['#b0443a', '#3a5a8c', '#c9a23a', '#3a7a4a'][i % 4]; c.fillRect(x + 20 + i * 17, y + 30 + i * 5, 7, 70); c.fillStyle = '#b9bbb8'; c.fillRect(x + 22 + i * 17, y + 100 + i * 5, 3, 46) }
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c9b060' : '#c4c6c4'; c.beginPath(); c.arc(x + 185 + (i % 3) * 60, y + 66 + Math.floor(i / 3) * 58, 19, 0, 7); c.fill(); c.fillStyle = 'rgba(40,34,24,.55)'; c.beginPath(); c.arc(x + 185 + (i % 3) * 60, y + 66 + Math.floor(i / 3) * 58, i % 2 ? 9 : 14, 0, 7); c.fill() }
    c.fillStyle = '#1a1816'; c.beginPath(); c.arc(x + 420, y + 70, 26, 0, 7); c.fill(); c.fillStyle = '#8fa4ac'; c.beginPath(); c.arc(x + 420, y + 70, 17, 0, 7); c.fill()
    c.strokeStyle = '#c4c6c4'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 390, y + 130); c.lineTo(x + 480, y + 160); c.moveTo(x + 392, y + 136); c.lineTo(x + 480, y + 160); c.stroke()
  }
}

let made: T.MeshStandardMaterial | undefined
export function signs() {
  if (made) return made
  made = new T.MeshStandardMaterial({ map: letteredMap(1024, paint), roughness: .7, vertexColors: true })
  made.name = 'lot5-signs'
  return made
}
