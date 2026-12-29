import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The printing on the six snacks, drawn once into shared sheets: fronts, backs and the relief of the foil.
// Brands are invented. A cell is one packet, twice as high as it is wide.

export const SNACKS = 6
// Share of the height taken by each heat seal.
export const SEAL = .09
export const TEETH = 18
const W = 384, H = 768, EDGE = H * SEAL
const SERIF = '"Noto Serif CJK HK", "PMingLiU", "Songti TC", serif'
const SANS = '"Noto Sans CJK HK", "Microsoft JhengHei", "PingFang HK", sans-serif'

type Piece = 'cracker' | 'peanut' | 'plum' | 'squid' | 'curl' | 'pea'
type Snack = { brand: string, name: string, english: string, stuff: string, ground: string, deep: string, ink: string, band: string, piece: Piece }
const snacks: Snack[] = [
  { brand: '海龍牌', name: '鮮蝦片', english: 'PRAWN CRACKERS', stuff: '木薯粉、鮮蝦、鹽、糖', ground: '#b8382a', deep: '#7c1c14', ink: '#fff0c8', band: '#e9b43c', piece: 'cracker' },
  { brand: '福記', name: '鹹脆花生', english: 'SALTED PEANUTS', stuff: '花生、鹽、五香粉', ground: '#d8ccaa', deep: '#a8926a', ink: '#7a1f16', band: '#a52a1e', piece: 'peanut' },
  { brand: '梅香牌', name: '甘草話梅', english: 'PRESERVED PLUMS', stuff: '梅子、鹽、糖、甘草', ground: '#6e2018', deep: '#3c0e0a', ink: '#f6dfae', band: '#2f6a50', piece: 'plum' },
  { brand: '順風牌', name: '炭燒魷魚絲', english: 'SHREDDED SQUID', stuff: '魷魚、糖、鹽、辣椒', ground: '#284c7c', deep: '#122744', ink: '#f4ecd8', band: '#b73524', piece: 'squid' },
  { brand: '金星牌', name: '香脆粟米條', english: 'CORN CURLS', stuff: '粟米、植物油、芝士粉', ground: '#d09a26', deep: '#96600c', ink: '#5a150c', band: '#1f4d86', piece: 'curl' },
  { brand: '豐年牌', name: '脆青豆', english: 'CRISP GREEN PEAS', stuff: '青豆、植物油、鹽', ground: '#2c6444', deep: '#133a26', ink: '#fbeec2', band: '#d8a22a', piece: 'pea' },
]
// The plain ground of each, for whoever needs a matching colour.
export const grounds = snacks.map(s => s.ground)

type Ctx = CanvasRenderingContext2D
type Rand = () => number

function words(c: Ctx, text: string, x: number, y: number, size: number, color: string, font = SANS, width = W - 40, weight = 700) {
  c.font = `${weight} ${size}px ${font}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y, width)
}

function oval(c: Ctx, x: number, y: number, a: number, b: number, turn: number, fill: string | CanvasGradient) {
  c.beginPath()
  c.ellipse(x, y, a, b, turn, 0, Math.PI * 2)
  c.fillStyle = fill
  c.fill()
}

// A rounded shade from the upper left, so the painted food reads as solid.
function round(c: Ctx, x: number, y: number, r: number, light: string, mid: string, dark: string) {
  const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .05, x, y, r * 1.1)
  g.addColorStop(0, light)
  g.addColorStop(.55, mid)
  g.addColorStop(1, dark)
  return g
}

function food(c: Ctx, piece: Piece, x: number, y: number, turn: number, r: Rand) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  c.shadowColor = 'rgba(30,10,0,.5)'
  c.shadowBlur = 9
  c.shadowOffsetY = 5
  if (piece === 'cracker') {
    oval(c, 0, 0, 46, 31, 0, round(c, 0, 0, 46, '#fff1dc', '#f3b58e', '#cf7450'))
    c.shadowColor = 'transparent'
    for (let i = 0; i < 16; i++) oval(c, (r() - .5) * 66, (r() - .5) * 40, 2 + r() * 4, 1.5 + r() * 2, r() * 3, i % 2 ? '#fbe0c4' : '#d9875f')
  } else if (piece === 'peanut') {
    for (const s of [-1, 1]) oval(c, s * 15, 0, 23, 18, 0, round(c, s * 15, 0, 23, '#f6dca4', '#cc9552', '#855426'))
    c.shadowColor = 'transparent'
    for (let i = 0; i < 26; i++) oval(c, (r() - .5) * 62, (r() - .5) * 26, 1.7, 1.2, r() * 3, 'rgba(105,62,22,.55)')
  } else if (piece === 'plum') {
    oval(c, 0, 0, 27, 24, 0, round(c, 0, 0, 27, '#c9826a', '#6c2a22', '#2c0d0b'))
    c.shadowColor = 'transparent'
    c.strokeStyle = 'rgba(30,6,4,.7)'
    c.lineWidth = 1.6
    for (let i = 0; i < 7; i++) {
      c.beginPath()
      c.moveTo(-20 + r() * 8, -14 + i * 5)
      c.quadraticCurveTo((r() - .5) * 20, -18 + i * 5 + r() * 9, 14 + r() * 8, -14 + i * 4.5)
      c.stroke()
    }
    for (let i = 0; i < 14; i++) oval(c, (r() - .5) * 36, (r() - .5) * 32, 1.3, 1.3, 0, '#e8d6c4')
  } else if (piece === 'squid') {
    c.lineCap = 'round'
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = ['#f6dfae', '#e3b771', '#c98f4c'][i % 3]
      c.lineWidth = 3 + r() * 3
      c.beginPath()
      c.moveTo(-52 + r() * 20, (r() - .5) * 34)
      c.bezierCurveTo(-18, (r() - .5) * 52, 18, (r() - .5) * 52, 34 + r() * 20, (r() - .5) * 34)
      c.stroke()
    }
  } else if (piece === 'curl') {
    c.lineCap = 'round'
    for (const [width, color, up] of [[24, '#a85f0c', 0], [19, '#efa526', -1.5], [7, '#ffdc7a', -5]] as const) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.arc(0, 16 + up, 31, Math.PI * 1.12, Math.PI * 1.88)
      c.stroke()
      c.shadowColor = 'transparent'
    }
  } else {
    oval(c, 0, 0, 19, 18, 0, round(c, 0, 0, 19, '#e6f2a6', '#8fae34', '#415c12'))
    c.shadowColor = 'transparent'
    for (let i = 0; i < 6; i++) oval(c, (r() - .5) * 24, (r() - .5) * 22, 1.4, 1.4, 0, 'rgba(250,250,215,.75)')
  }
  c.restore()
}

// Heat seals: the film pressed flat in fine upright ridges, silvered where the ink has cracked.
function seals(c: Ctx, r: Rand) {
  for (const top of [0, H - EDGE]) {
    c.fillStyle = 'rgba(225,222,210,.16)'
    c.fillRect(0, top, W, EDGE)
    // Short bars of rubbed ink on the raised ribs, clear of the cut teeth.
    for (let i = 0; i < TEETH; i++) {
      const x = W * (.01 + .98 * (i + .5) / TEETH)
      c.fillStyle = 'rgba(255,250,232,.17)'
      c.fillRect(x - 2, top + 10, 4, EDGE - 20)
      c.fillStyle = 'rgba(20,8,0,.12)'
      c.fillRect(x + 3, top + 10, 2, EDGE - 20)
    }
    c.fillStyle = 'rgba(20,8,0,.3)'
    c.fillRect(0, top ? top : EDGE - 3, W, 3)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = 'rgba(235,232,222,.55)'
      c.fillRect(r() * W, top + r() * EDGE, 1 + r() * 3, 1 + r() * 2)
    }
  }
}

// Handling on a rail: rubbed creases, a little fade and the lane's dust settled low.
function wear(c: Ctx, r: Rand) {
  c.lineCap = 'round'
  for (let i = 0; i < 26; i++) {
    const x = r() < .6 ? (r() < .5 ? r() * 40 : W - r() * 40) : r() * W, y = EDGE + r() * (H - 2 * EDGE)
    c.strokeStyle = `rgba(255,248,230,${.08 + r() * .16})`
    c.lineWidth = .8 + r() * 1.4
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 30)
    c.stroke()
  }
  for (let i = 0; i < 2600; i++) {
    c.fillStyle = r() < .5 ? 'rgba(60,44,28,.16)' : 'rgba(255,246,224,.11)'
    c.fillRect(r() * W, H * (1 - r() * r()), 1.6, 1.6)
  }
  const dust = c.createLinearGradient(0, H * .62, 0, H)
  dust.addColorStop(0, 'rgba(120,100,70,0)')
  dust.addColorStop(1, 'rgba(120,100,70,.18)')
  c.fillStyle = dust
  c.fillRect(0, H * .62, W, H * .38)
}

function ground(c: Ctx, s: Snack) {
  const g = c.createLinearGradient(0, 0, W, 0)
  g.addColorStop(0, s.deep)
  g.addColorStop(.22, s.ground)
  g.addColorStop(.78, s.ground)
  g.addColorStop(1, s.deep)
  c.fillStyle = g
  c.fillRect(0, 0, W, H)
}

function front(c: Ctx, s: Snack, r: Rand) {
  ground(c, s)
  // A sunburst behind the food.
  c.fillStyle = 'rgba(255,240,200,.13)'
  for (let i = 0; i < 18; i += 2) {
    c.beginPath()
    c.moveTo(W / 2, 468)
    c.arc(W / 2, 468, 520, i * Math.PI / 9, (i + 1) * Math.PI / 9)
    c.fill()
  }
  const bandInk = s.piece === 'cracker' || s.piece === 'pea' ? s.deep : '#fff6de'
  // Brand on a lozenge under the top seal.
  oval(c, W / 2, 122, 112, 36, 0, s.ink)
  oval(c, W / 2, 122, 104, 30, 0, s.band)
  words(c, s.brand, W / 2, 124, 38, bandInk, SERIF, 180, 900)
  // The name, large, with a dark keyline set a little off register.
  const size = Math.min(86, 350 / s.name.length)
  c.lineJoin = 'round'
  c.font = `900 ${size}px ${SERIF}`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.strokeStyle = s.ground === snacks[1].ground || s.piece === 'curl' ? '#fff4d6' : s.deep
  c.lineWidth = 11
  c.strokeText(s.name, W / 2 + 2, 212, W - 40)
  words(c, s.name, W / 2, 210, size, s.ink, SERIF, W - 40, 900)
  c.fillStyle = s.band
  c.fillRect(34, 264, W - 68, 40)
  words(c, s.english, W / 2, 285, 28, bandInk, SANS, W - 90)
  // Leave room for the small print above the bottom gathers.
  c.save()
  c.translate(W / 2, 441)
  c.scale(.84, .84)
  c.translate(-W / 2, -468)
  oval(c, W / 2, 468, 156, 150, 0, s.ink)
  oval(c, W / 2, 468, 146, 140, 0, round(c, W / 2, 468, 150, '#fffaf0', '#eadfc4', '#b9a781'))
  const many = s.piece === 'pea' || s.piece === 'plum' ? 34 : s.piece === 'squid' ? 11 : 19
  for (let i = 0; i < many; i++) {
    // Spread by the golden angle, the last on top toward the front.
    const at = i * 2.4, far = Math.sqrt((many - i) / many) * 100
    food(c, s.piece, W / 2 + Math.cos(at) * far, 468 + Math.sin(at) * far * .9, (r() - .5) * 2.4, r)
  }
  c.restore()
  wear(c, r)
  c.fillStyle = '#f8edcf'
  c.fillRect(26, 576, W - 52, 88)
  const small = '#362013'
  words(c, '淨重 40 克', 111, 601, 32, small, SANS, 160)
  words(c, '香港製造', 273, 601, 32, small, SANS, 160)
  words(c, '成份：' + s.stuff, W / 2, 641, 26, small, SANS, W - 70, 600)
  seals(c, r)
}

function back(c: Ctx, s: Snack, r: Rand) {
  ground(c, s)
  // The lap seam where the film was folded round and welded.
  c.fillStyle = 'rgba(230,228,215,.3)'
  c.fillRect(W / 2 - 4, 0, 30, H)
  c.fillStyle = 'rgba(20,8,0,.3)'
  c.fillRect(W / 2 + 26, 0, 3, H)
  c.fillStyle = '#eee5cc'
  c.fillRect(30, 250, 140, 300)
  words(c, s.name, 100, 284, 30, '#2a1c14', SERIF, 124, 900)
  words(c, '成份', 100, 334, 22, '#2a1c14', SANS, 124)
  s.stuff.split('、').forEach((item, i) => words(c, item, 100, 368 + i * 28, 20, '#2a1c14', SANS, 124, 500))
  words(c, '開封後請即食用', 100, 494, 17, '#2a1c14', SANS, 124, 500)
  words(c, '香港製造', 100, 524, 19, '#2a1c14', SERIF, 124)
  seals(c, r)
  wear(c, r)
}

// Height only: the ridges of the seals and the sharp creases the air leaves running out from them.
function relief(c: Ctx) {
  const r = random(419)
  c.fillStyle = '#808080'
  c.fillRect(0, 0, W, H)
  for (const top of [0, H - EDGE]) for (let i = 0; i < TEETH; i++) {
    const x = W * (.01 + .98 * (i + .5) / TEETH)
    c.fillStyle = '#989898'
    c.fillRect(x - 2, top + 10, 4, EDGE - 20)
  }
  c.filter = 'blur(2px)'
  c.lineCap = 'round'
  for (let i = 0; i < 60; i++) {
    const low = i % 2, x = r() * W, from = low ? H - EDGE : EDGE, long = (18 + r() * 80) * (low ? -1 : 1)
    c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.45)'
    c.lineWidth = 2 + r() * 4
    c.beginPath()
    c.moveTo(x, from)
    c.lineTo(x + (W / 2 - x) * .12 + (r() - .5) * 20, from + long)
    c.stroke()
  }
  c.filter = 'none'
}

function sheet(draw: (c: Ctx, s: Snack, r: Rand) => void, seed: number) {
  return canvasMap(W * SNACKS, H, c => snacks.forEach((s, i) => {
    c.save()
    c.translate(i * W, 0)
    c.beginPath()
    c.rect(0, 0, W, H)
    c.clip()
    draw(c, s, random(seed + i * 131))
    c.restore()
  }), false, 1536)
}

export const frontSheet = () => sheet(front, 71)
export const backSheet = () => sheet(back, 907)
export function reliefSheet() {
  const map = canvasMap(W, H, relief)
  map.colorSpace = T.NoColorSpace
  return map
}
