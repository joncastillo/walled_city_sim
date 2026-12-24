import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { rng } from './lot-1-kit'
import { atlas, blotches, BRUSH, runs, speckle, type Draw } from './lot-1-paint'

// The painted maps of the noodle and congee shop: its boards and bills, the striped canvas of its blind and the
// brushed steel of its counter. The shop and every word on it are invented; the wording uses only characters the
// project's brush files hold.
type C2 = CanvasRenderingContext2D

// Cheung Kee congee and noodles.
const NAME = '\u{7965}\u{8a18}\u{7ca5}\u{9eb5}'
// Fresh fish congee, pork congee, pork offal congee, fish noodles, rice noodles, pork noodles.
const DISHES = ['\u{9bae}\u{9b5a}\u{7ca5}', '\u{8c6c}\u{8089}\u{7ca5}', '\u{8c6c}\u{96dc}\u{7ca5}', '\u{9b5a}\u{9eb5}', '\u{7c73}\u{7c89}', '\u{8c6c}\u{8089}\u{9eb5}']
const PRICES = ['\u{4e5d}\u{5143}', '\u{4e94}\u{5143}', '\u{4e5d}\u{5143}', '\u{4e94}\u{5143}', '\u{4e94}\u{5143}', '\u{4e5d}\u{5143}']

function letters(c: C2, text: string, x0: number, y0: number, x1: number, y1: number, ink: string, down = false, size = .82) {
  const all = [...text], n = all.length, cell = down ? (y1 - y0) / n : (x1 - x0) / n, px = Math.min(cell, down ? x1 - x0 : y1 - y0) * size
  c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + px + 'px ' + BRUSH
  all.forEach((sign, i) => down ? c.fillText(sign, (x0 + x1) / 2, y0 + cell * (i + .5) + px * .04) : c.fillText(sign, x1 - cell * (i + .5), (y0 + y1) / 2 + px * .04))
}

// The name board: red brush characters on cream, read from the right, greasy from the cooking below.
const board: Draw = (c, w, h) => {
  c.fillStyle = '#e6dfc9'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 16, 401, ['rgba(130,110,70,.14)', 'rgba(255,252,240,.18)'], .2)
  letters(c, NAME, 60, 6, w - 60, h - 6, '#a51f18')
  c.strokeStyle = '#a51f18'; c.lineWidth = 5; c.strokeRect(12, 12, w - 24, h - 24)
  runs(c, w, 0, 110, 403, h * 1.2, '90,72,44', .32)
  const smoke = c.createLinearGradient(0, h * .5, 0, h); smoke.addColorStop(0, 'rgba(70,56,36,0)'); smoke.addColorStop(1, 'rgba(70,56,36,.35)')
  c.fillStyle = smoke; c.fillRect(0, h * .5, w, h * .5)
  speckle(c, w, h, w * h / 50, 405, .14, 2)
}

// The price list on the counter front: dishes down the board in black, prices in red beneath each.
const prices: Draw = (c, w, h) => {
  c.fillStyle = '#e9e4d3'; c.fillRect(0, 0, w, h)
  const n = DISHES.length, cell = w / n
  DISHES.forEach((dish, i) => {
    const x1 = w - i * cell, x0 = x1 - cell
    letters(c, dish, x0 + 6, 12, x1 - 6, h * .66, '#1b1916', true)
    letters(c, PRICES[i], x0 + 10, h * .7, x1 - 10, h - 12, '#a51f18', true)
    c.fillStyle = 'rgba(60,50,40,.35)'; c.fillRect(x0, 8, 2, h - 16)
  })
  blotches(c, w, h, 12, 411, ['rgba(120,96,56,.2)'], .25)
  runs(c, w, 0, 26, 413, h, '100,80,50', .25); speckle(c, w, h, 2500, 415, .12, 2)
  c.strokeStyle = '#3a2a20'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6)
}

// Red paper slips pasted on the wall inside, one dish each, curling and faded.
const slips: Draw = (c, w, h) => {
  const n = 5, cell = w / n, r = rng(421)
  for (let i = 0; i < n; i++) {
    c.fillStyle = ['#c23a2c', '#cf5a3e', '#b9342a', '#d4694a', '#c8452f'][i]; c.fillRect(i * cell, 0, cell, h)
    letters(c, DISHES[i], i * cell + 8, 10, (i + 1) * cell - 8, h - 10, '#17130f', true)
    c.fillStyle = 'rgba(255,230,200,' + (.1 + r() * .2) + ')'; c.fillRect(i * cell, h * r() * .6, cell, h * .3)
  }
  speckle(c, w, h, 2000, 423, .14, 2)
}

// A calendar pad of the kind every shop hung: a red head with the character for good fortune, the day's sheet below.
const calendar: Draw = (c, w, h) => {
  c.fillStyle = '#b72a22'; c.fillRect(0, 0, w, h * .3)
  c.fillStyle = '#ece7d6'; c.fillRect(0, h * .3, w, h * .7)
  letters(c, '\u{798f}', 10, 4, w - 10, h * .28, '#f0d890')
  c.fillStyle = '#b72a22'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + h * .46 + 'px Georgia, serif'; c.fillText('24', w / 2, h * .62)
  speckle(c, w, h, 500, 431, .12, 2)
}

// Awning canvas: broad blue and white stripes down the fall, sun-faded, with mildew and rust at the frame.
function stripes(c: C2) {
  const s = 256
  c.fillStyle = '#e4e0d2'; c.fillRect(0, 0, s, s)
  c.fillStyle = '#3f5f8f'; c.fillRect(0, 0, s / 2, s)
  for (let i = 0; i < s; i += 2) { c.fillStyle = 'rgba(30,30,40,.06)'; c.fillRect(i, 0, 1, s); c.fillRect(0, i, s, 1) }
  blotches(c, s, s, 26, 441, ['rgba(236,230,214,.22)', 'rgba(70,74,58,.2)', 'rgba(110,84,50,.14)'], .16)
  speckle(c, s, s, 4000, 443, .12, 2)
}

// Stainless sheet: brushed along its length, dulled by grease and wiped in arcs.
function steel(c: C2) {
  const s = 256, r = rng(451)
  c.fillStyle = '#c3c6c4'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,' + r() * .18 + ')' : 'rgba(40,44,46,' + r() * .16 + ')'; c.fillRect(r() * s, r() * s, 20 + r() * 120, 1) }
  blotches(c, s, s, 16, 453, ['rgba(110,96,60,.14)', 'rgba(255,255,255,.12)'], .2)
  for (let i = 0; i < 12; i++) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 6; c.beginPath(); c.arc(r() * s, r() * s, 30 + r() * 60, r() * 6, r() * 6 + 1.6); c.stroke() }
}

export type ShopMaps = ReturnType<typeof make>
let made: ShopMaps | undefined
export function shopMaps() { return made ??= make() }

function make() {
  const sheet = atlas(1024, { board: [0, 0, 1024, 180, board], prices: [0, 184, 600, 360, prices], slips: [604, 184, 400, 300, slips], calendar: [604, 488, 160, 220, calendar] }, true)
  return {
    rect: sheet.rect,
    signs: new T.MeshStandardMaterial({ map: sheet.map, roughness: .65, vertexColors: true }),
    canvas: new T.MeshStandardMaterial({ map: canvasMap(256, 256, stripes), roughness: .95, vertexColors: true, side: T.DoubleSide }),
    steel: new T.MeshStandardMaterial({ map: canvasMap(256, 256, steel), roughness: .38, metalness: .45, vertexColors: true }),
    glow: new T.MeshStandardMaterial({ color: '#f4f8f2', emissive: '#e8f4ec', emissiveIntensity: 1.6, roughness: .4, vertexColors: true }),
  }
}
