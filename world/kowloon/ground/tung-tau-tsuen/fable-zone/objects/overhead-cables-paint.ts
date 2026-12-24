import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import type { Rect } from './lot-7-kit'
import { blotch, FONT, lettered, speckle, streaks } from './lot-7-paint'

// The lettered and dialled faces of the street front's small fittings, on one sheet: the street name plate, two
// electricity meter faces and a danger notice. Cells are [left, top, right, bottom] as shares of the sheet.
const made = new Map<string, T.Material>()
const once = <M extends T.Material>(key: string, make: () => M) => (made.get(key) ?? made.set(key, make()).get(key)) as M
const W = 1024, H = 512
const cell = (x: number, y: number, w: number, h: number): Rect => [x / W, y / H, (x + w) / W, (y + h) / H]
export const FACE = { plate: cell(0, 0, 768, 288), meterA: cell(768, 0, 128, 160), meterB: cell(896, 0, 128, 160), danger: cell(768, 160, 256, 128), lid: cell(0, 288, 224, 224) }

type Ctx = CanvasRenderingContext2D

// The name plate. TUNG TAU TSUEN ROAD and its characters are the real name of this road. The layout is the
// Hong Kong plate of the time: white enamel, black block capitals over black characters, a thin black line round
// the edge. On plates of that age the characters read from right to left, as they do here.
function plate(c: Ctx) {
  const w = 768, h = 288
  c.fillStyle = '#ebe8dc'; c.fillRect(0, 0, w, h)
  blotch(c, w, h, 5, 30, 110, .05)
  c.strokeStyle = '#191817'; c.lineWidth = 7; c.strokeRect(13, 13, w - 26, h - 26)
  c.fillStyle = '#161514'; c.textAlign = 'center'; c.textBaseline = 'middle'
  // Narrow block capitals, as the plates had: the line is drawn wide and pressed to fit.
  c.font = '700 86px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'
  const name = 'TUNG TAU TSUEN ROAD', press = Math.min(.8, (w - 104) / c.measureText(name).width)
  c.save(); c.translate(w / 2, 94); c.scale(press, 1)
  c.strokeStyle = '#161514'; c.lineWidth = 3.5; c.lineJoin = 'round'
  c.strokeText(name, 0, 0); c.fillText(name, 0, 0)
  c.restore()
  c.font = '700 100px ' + FONT
  ;[...'東頭村道'].forEach((s, i) => c.fillText(s, w / 2 + (1.5 - i) * 158, 204))
  // Enamel chipped at the four screws and along the lower edge, with the rust that follows.
  const r = random(77)
  for (const [x, y] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) {
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(' + (92 + r() * 50) + ',' + (44 + r() * 24) + ',20,' + (.3 + r() * .4) + ')'; c.fillRect(x + (r() - .5) * 20, y + (r() - .2) * 22, 2 + r() * 4, 2 + r() * 6) }
    c.fillStyle = '#4a4640'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill()
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 5, y - 1, 10, 2)
  }
  streaks(c, w, h, 6, 26, '118,60,26', 30, 30, 240, .34)
  streaks(c, w, h, 7, 40, '44,42,36', 0, 12, 260, .2)
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(70,40,24,' + (.3 + r() * .5) + ')'; c.fillRect(r() * w, h - 16 + r() * 14, 3 + r() * 16, 2 + r() * 6) }
  speckle(c, w, h, 8, 2600, .14, .08)
}

// A kilowatt-hour meter of the time seen through its window: four small dials, the edge of the turning disc and a
// plate of small print (drawn as lines: no maker is named).
function meter(c: Ctx, seed: number) {
  const r = random(seed)
  c.fillStyle = '#1b1a19'; c.fillRect(0, 0, 128, 160)
  c.fillStyle = '#d9d5c4'; c.beginPath(); c.roundRect(12, 12, 104, 112, 10); c.fill()
  for (let i = 0; i < 4; i++) {
    const x = 28 + i * 24, y = 40
    c.strokeStyle = '#2a2826'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 10, 0, 7); c.stroke()
    const a = r() * 6.283
    c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); c.stroke()
  }
  c.fillStyle = '#2a2826'
  for (let i = 0; i < 4; i++) c.fillRect(24, 62 + i * 7, 50 + r() * 30, 2)
  // The slot with the disc and its red mark.
  c.fillStyle = '#111'; c.fillRect(20, 96, 88, 14); c.fillStyle = '#b9b7ae'; c.fillRect(22, 101, 84, 4); c.fillStyle = '#b02a20'; c.fillRect(30 + r() * 60, 101, 8, 4)
  // Glass: a slant of light and dust in the corners.
  const g = c.createLinearGradient(12, 12, 116, 124); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.35, 'rgba(255,255,255,.03)'); g.addColorStop(1, 'rgba(60,54,40,.3)')
  c.fillStyle = g; c.beginPath(); c.roundRect(12, 12, 104, 112, 10); c.fill()
  // The terminal cover below, with its sealing screw.
  c.fillStyle = '#242322'; c.fillRect(8, 130, 112, 26); c.fillStyle = '#8a8880'; c.beginPath(); c.arc(64, 143, 4, 0, 7); c.fill()
  speckle(c, 128, 160, seed + 1, 300, .2, .1)
}

function sheet(c: Ctx) {
  c.clearRect(0, 0, W, H)
  plate(c)
  c.save(); c.translate(768, 0); meter(c, 31); c.restore()
  c.save(); c.translate(896, 0); meter(c, 47); c.restore()
  // Danger notice of the supply company's kind: red on white, the characters for danger over the word.
  c.save(); c.translate(768, 160)
  c.fillStyle = '#e9e5d6'; c.fillRect(0, 0, 256, 128)
  c.strokeStyle = '#a8261c'; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116)
  c.fillStyle = '#a8261c'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '700 58px ' + FONT; c.fillText('危', 170, 46); c.fillText('險', 86, 46)
  c.font = '700 30px Arial, sans-serif'; c.fillText('DANGER', 128, 98)
  streaks(c, 256, 128, 9, 14, '118,60,26', 0, 10, 110, .4); speckle(c, 256, 128, 10, 500, .18, .1)
  c.restore()
  // The lid of a cast junction box: a raised rim, four screws, a cast lozenge in the middle.
  c.save(); c.translate(0, 288)
  c.fillStyle = '#d6d6d0'; c.fillRect(0, 0, 224, 224)
  blotch(c, 224, 224, 11, 20, 60, .12)
  c.strokeStyle = 'rgba(30,30,28,.6)'; c.lineWidth = 5; c.strokeRect(10, 10, 204, 204)
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.strokeRect(14, 14, 196, 196)
  c.strokeStyle = 'rgba(30,30,28,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(112, 70); c.lineTo(160, 112); c.lineTo(112, 154); c.lineTo(64, 112); c.closePath(); c.stroke()
  for (const [x, y] of [[26, 26], [198, 26], [26, 198], [198, 198]]) { c.fillStyle = 'rgba(110,56,24,.6)'; c.fillRect(x - 2, y, 5, 22); c.fillStyle = '#55524c'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.fillStyle = '#22201e'; c.fillRect(x - 6, y - 1, 12, 2) }
  streaks(c, 224, 224, 12, 18, '112,58,26', 0, 20, 200, .5)
  const q = random(13)
  for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(' + (96 + q() * 40) + ',' + (46 + q() * 22) + ',22,' + (.3 + q() * .5) + ')'; c.fillRect(q() * 224, 150 + q() * 74, 2 + q() * 6, 2 + q() * 4) }
  speckle(c, 224, 224, 14, 900, .2, .1)
  c.restore()
}

export const faces = () => once('overhead-faces', () => new T.MeshStandardMaterial({ map: lettered(W, H, sheet), roughness: .42, metalness: .1, vertexColors: true }))
// A lit fluorescent tube: a cool white that carries its own light, greyed at the ends where the tube has blackened.
export const tubeLight = () => once('overhead-tube', () => new T.MeshStandardMaterial({ color: '#f2f5f0', emissive: '#e6f0ea', emissiveIntensity: .85, roughness: .3, vertexColors: true }))
