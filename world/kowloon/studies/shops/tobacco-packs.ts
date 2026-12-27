// Printed card for the cigarette packs and cartons: the narrow sides, lids and carton faces that the pack art does
// not cover. Brand names and colours follow the pack art; the layout and small print are inferred and unreadable.
import { canvasMap } from '../../../../materials/canvas-map'
import { T, random } from './kit'
import { artMaterial } from './art'

type Brand = { name: string, body: string, band: string, ink: string }
const brand = (name: string, body: string, band: string, ink = band): Brand => ({ name, body, band, ink })
export const brands: Record<string, Brand> = {
  kent: brand('KENT', '#dedbd0', '#27304e'), 'kent-lights': brand('KENT', '#dedbd0', '#9a2a22', '#27304e'),
  marlboro: brand('Marlboro', '#a82a20', '#d8d4c8'), 'marlboro-lights': brand('Marlboro', '#dcd8cc', '#a8894a', '#3a2c14'),
  winston: brand('Winston', '#a5271f', '#dcd6c6'), 'winston-gold': brand('Winston', '#a8864a', '#8e2a20', '#3a1c10'),
  salem: brand('Salem', '#2f6a5a', '#dcdcd0'), benson: brand('BENSON', '#ae8c48', '#3a2c14'),
  lucky: brand('LUCKY', '#dcd8cc', '#a02a22'), capstan: brand('CAPSTAN', '#dedad0', '#28427a'),
}

// Lines of small print, too small to read at any distance a walker gets to.
function smallPrint(c: CanvasRenderingContext2D, x: number, y: number, w: number, lines: number, ink: string, seed: number) {
  const r = random(seed)
  c.fillStyle = ink
  for (let i = 0; i < lines; i++) for (let at = x; at < x + w - 3;) {
    const word = Math.min(x + w - at, 2 + r() * 7)
    c.fillRect(at, y + i * 4, word, 1.6)
    at += word + 1.5
  }
}

// A narrow side of a flip-top pack, `front` being the canvas edge that meets the face.
function side(b: Brand, seed: number, front: 'left' | 'right') {
  return canvasMap(64, 236, c => {
    c.fillStyle = b.body; c.fillRect(0, 0, 64, 236)
    c.fillStyle = b.band; c.fillRect(0, 196, 64, 12)
    if (front === 'left') {
      c.save(); c.translate(32, 132); c.rotate(Math.PI / 2)
      c.fillStyle = b.ink; c.font = 'bold 30px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(b.name, 0, 0, 112)
      c.restore()
    } else smallPrint(c, 9, 92, 46, 22, b.ink + 'b0', seed)
    // The cut of the flip-top lid, slanting down towards the face: a shadow with the card edge lit above it.
    const [a, z] = front === 'left' ? [62, 40] : [40, 62]
    for (const [dy, colour, width] of [[0, '#00000080', 2.5], [-2.5, '#ffffff70', 1.5]] as const) {
      c.strokeStyle = colour; c.lineWidth = width
      c.beginPath(); c.moveTo(0, a + dy); c.lineTo(64, z + dy); c.stroke()
    }
    // Card corners catch the light, and the cellophane wrinkles along them.
    c.fillStyle = '#ffffff45'; c.fillRect(0, 0, 3, 236); c.fillRect(61, 0, 3, 236)
    c.fillStyle = '#00000030'; c.fillRect(3, 0, 2, 236); c.fillRect(0, 230, 64, 6)
    c.fillStyle = '#c9a44e'; c.fillRect(0, 20, 64, 3)
  })
}

function lid(b: Brand) {
  return canvasMap(128, 64, c => {
    c.fillStyle = b.body; c.fillRect(0, 0, 128, 64)
    c.fillStyle = b.band; c.fillRect(20, 14, 88, 32)
    c.fillStyle = b.body; c.font = 'bold 19px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(b.name, 64, 30, 78)
    // The gilt tear strip and the envelope folds of the cellophane at each end.
    c.fillStyle = '#c9a44e'; c.fillRect(0, 51, 128, 3)
    c.strokeStyle = '#ffffff80'; c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(0, 0); c.lineTo(20, 24); c.lineTo(20, 40); c.lineTo(0, 64)
    c.moveTo(128, 0); c.lineTo(108, 24); c.lineTo(108, 40); c.lineTo(128, 64)
    c.stroke()
  })
}

const sheets = new Map<string, T.Material[]>()

// Sides, lid, foot, face and back of one brand, in box order. The cellophane makes them glossier than bare card.
export function packFinish(name: string) {
  if (!sheets.has(name)) {
    const b = brands[name], seed = name.length * 31 + name.charCodeAt(0)
    const card = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .28 })
    const face = artMaterial('pack-' + name).clone()
    face.roughness = .27
    const top = card(lid(b))
    sheets.set(name, [card(side(b, seed, 'left')), card(side(b, seed + 1, 'right')), top, top, face, face])
  }
  return sheets.get(name)!
}

// One printed panel of a carton of ten: the name between two stripes, small print and the knocks of handling.
function panel(b: Brand, w: number, h: number, seed: number, upright = false) {
  return canvasMap(upright ? h : w, upright ? w : h, c => {
    if (upright) { c.translate(h, 0); c.rotate(Math.PI / 2) }
    const r = random(seed)
    c.fillStyle = b.body; c.fillRect(0, 0, w, h)
    c.fillStyle = b.band; c.fillRect(0, h * .08, w, h * .07); c.fillRect(0, h * .83, w, h * .07)
    c.fillStyle = b.ink; c.font = `bold ${h * .48}px Georgia,serif`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(b.name, w * .46, h * .5, w * .6)
    smallPrint(c, w * .8, h * .3, w * .15, Math.max(1, Math.floor(h * .4 / 4)), b.ink + '90', seed)
    // Cellophane seam, rubbed corners and dust.
    c.fillStyle = '#ffffff40'; c.fillRect(w * .12, 0, 2, h); c.fillRect(0, 0, w, 2)
    c.fillStyle = '#00000038'; c.fillRect(0, h - 2, w, 2)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? '#4a341440' : '#f4ead060'
      const end = r() < .5 ? r() * w * .1 : w - r() * w * .1
      c.fillRect(i % 2 ? end : r() * w, r() * h, 1 + r() * 3, 1 + r() * 1.5)
    }
  })
}

const card = (map: T.Texture) => new T.MeshStandardMaterial({ map, roughness: .4 })

// A carton lying with its length along x, in box order.
export function cartonAlong(name: string) {
  const b = brands[name], long = card(panel(b, 512, 100, 5)), top = card(panel(b, 512, 200, 9)), end = card(panel(b, 160, 80, 13))
  return [end, end, top, top, long, long]
}

// A carton laid end on, its length along z, in box order.
const stacked = new Map<string, T.Material[]>()
export function cartonEndOn(label: string, body: string, ink: string) {
  if (!stacked.has(label)) {
    const b = brand(label, body, ink)
    const long = card(panel(b, 320, 64, 21)), top = card(panel(b, 320, 176, 25, true)), end = card(panel(b, 128, 48, 29))
    stacked.set(label, [long, long, top, top, end, end])
  }
  return stacked.get(label)!
}
