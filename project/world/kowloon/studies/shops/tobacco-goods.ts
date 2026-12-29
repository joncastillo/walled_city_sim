import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { tier } from '../../../../../engine/quality'
import { glossy } from '../../../../materials/shop-reflection'
import { T, box, place, random, canvasMap } from './kit'
import { print, type Ware } from './wares'

// The stock on the tobacco shop's back shelves: seamed tins, wrapped cartons, paper stacks and what is put by.
// Products P15 does not let us read carry only the plain name of the goods, never a brand; these labels are
// stand-ins drawn for the shop, not a record of what was printed.
export type Goods = { name: string, sub: string, ground: string, ink: string }
export const goods = {
  milk: { name: '煉奶', sub: 'CONDENSED MILK', ground: '#e4d8b8', ink: '#24486e' },
  sardine: { name: '沙甸魚', sub: 'SARDINES', ground: '#d8b450', ink: '#8c2418' },
  tea: { name: '香片', sub: 'JASMINE TEA', ground: '#345c40', ink: '#e6d8a8' },
  tissue: { name: '紙巾', sub: 'TISSUES', ground: '#d99aa8', ink: '#7c2c48' },
  soap: { name: '香皂', sub: 'TOILET SOAP', ground: '#98c0a8', ink: '#24503c' },
  laundry: { name: '肥皂', sub: 'LAUNDRY SOAP', ground: '#ddd4b8', ink: '#9c281c' },
  crackers: { name: '蝦片', sub: 'PRAWN CRACKERS', ground: '#b23c2c', ink: '#f0dca4' },
  sweets: { name: '糖果', sub: 'SWEETS', ground: '#31597c', ink: '#eadcae' },
  soy: { name: '生抽', sub: 'SOY SAUCE', ground: '#d8c490', ink: '#7c2014' },
  vinegar: { name: '白醋', sub: 'VINEGAR', ground: '#e0d8c0', ink: '#2c4c34' },
} satisfies Record<string, Goods>

// The same names for the shared bottle, which letters its own label.
export const bottled = (item: Goods): Ware => ({ name: item.name, caption: item.sub, ground: item.ground, ink: item.ink })

// Foxing, scuffed corners and the grey of a shelf that is never cleared.
function age(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < 24; i++) {
    c.fillStyle = 'rgba(96,66,24,.13)'
    c.beginPath()
    c.ellipse(r() * w, r() * h, 2 + r() * 16, 2 + r() * 10, r() * 3, 0, 7)
    c.fill()
  }
  for (let i = 0; i < 320; i++) {
    c.fillStyle = i % 3 ? 'rgba(46,30,14,.2)' : 'rgba(246,236,210,.3)'
    c.fillRect(r() * w, i % 2 ? r() * h : i % 4 ? r() * h * .08 : h - r() * h * .08, 1 + r() * 4, 1 + r() * 2)
  }
  const foot = c.createLinearGradient(0, h * .7, 0, h)
  foot.addColorStop(0, 'rgba(40,28,14,0)')
  foot.addColorStop(1, 'rgba(40,28,14,.28)')
  c.fillStyle = foot
  c.fillRect(0, h * .7, w, h * .3)
}

const printed = new Map<string, T.MeshStandardMaterial>()
// A label `aspect` times as wide as it is high, so the lettering is never stretched.
function label(item: Goods, aspect: number, repeat = 1) {
  const wide = Math.max(.6, Math.min(6, Math.round(aspect * 4) / 4)), key = item.name + wide + ':' + repeat
  let made = printed.get(key)
  if (!made) {
    const h = 128, w = Math.round(h * wide)
    const map = canvasMap(w, h, c => {
      c.fillStyle = item.ground
      c.fillRect(0, 0, w, h)
      c.strokeStyle = c.fillStyle = item.ink
      c.lineWidth = 5
      c.strokeRect(6, 6, w - 12, h - 12)
      c.lineWidth = 1.5
      c.strokeRect(13, 13, w - 26, h - 26)
      // Keep the long milk wrappers readable around the curve. The red rules
      // and cream reserve are a provisional two-ink design for the existing name.
      const milk = item === goods.milk
      if (milk) {
        c.fillRect(0, 14, w, 100)
        c.fillStyle = '#9b3925'
        for (const y of [3, 119]) c.fillRect(0, y, w, 6)
        c.fillStyle = item.ground
        c.beginPath()
        c.ellipse(w / 2, 64, w * .31, 60, 0, 0, Math.PI * 2)
        c.fill()
      }
      // A sunburst at each end of a long wrapper.
      if (wide >= (milk ? 3.5 : 2)) for (const x of [h * .36, w - h * .36]) {
        for (let i = 0; i < 16; i++) {
          c.beginPath()
          c.moveTo(x, h / 2)
          c.arc(x, h / 2, h * .25, i * Math.PI / 8, i * Math.PI / 8 + .19)
          c.fill()
        }
      }
      c.fillStyle = item.ink
      const room = milk ? w * .43 : wide >= 2 ? w - h * 1.3 : w - 36
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `bold ${Math.min(62, room / item.name.length)}px "KaiTi","Microsoft JhengHei",serif`
      c.fillText(item.name, w / 2, h * .42, room)
      c.font = 'bold 17px Georgia,serif'
      if (milk) c.fillStyle = '#9b3925'
      c.fillText(item.sub, w / 2, h * .76, room)
      c.fillRect(w / 2 - room * .3, h * .65, room * .6, 2)
      if (repeat > 1) {
        // Ink rubbed away at the two edges under the rolled seams.
        const r = random(w)
        c.fillStyle = '#f2e4bf88'
        for (let i = 0; i < w; i++) {
          const inset = r() ** 3 * 13
          c.fillRect(r() * w, i % 2 ? inset : h - inset - 1, 1 + r() * 5, 1)
        }
      }
      age(c, w, h, item.name.charCodeAt(0) + Math.round(wide * 10))
    })
    map.repeat.x = repeat
    // The cylinder starts at +Z. Match the front registration of the P15 art.
    if (repeat > 1) map.offset.x = .5
    made = new T.MeshStandardMaterial({ map, roughness: repeat > 1 ? .68 : .6 })
    printed.set(key, made)
  }
  return made
}

let tinned: T.Material | undefined
// Tinplate gone dull, with rust coming through in specks.
const tinplate = () => tinned ??= glossy({ map: canvasMap(128, 128, c => {
  const r = random(815)
  c.fillStyle = '#b4b0a0'
  c.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 420; i++) {
    c.fillStyle = i % 5 ? (i % 2 ? '#6e6a5c40' : '#e8e4d438') : '#7c42188c'
    c.fillRect(r() * 128, r() * 128, 1 + r() * (i % 5 ? 7 : 2), 1 + r() * 2)
  }
}) }, .3)

const shapes = new Map<string, T.BufferGeometry>()
const shaped = (key: string, make: () => T.BufferGeometry) => {
  if (!shapes.has(key)) shapes.set(key, make())
  return shapes.get(key)!
}

// One can, base at y: rolled seams standing proud at both ends, a sunk lid and the paper between the seams.
function can(g: T.Object3D, side: T.Material, x: number, y: number, z: number, radius: number, height: number, yaw: number) {
  const sides = tier === 'low' ? 8 : 20, key = sides + ':' + radius + ':' + height
  const metal = shaped('can' + key, () => {
    // Mirror the pressed end so stacked cans rest rim to rim. Keep the
    // shoulders inside the paper radius by the time the wrapper starts.
    const end = tier === 'low' ? [
      [0, .002], [radius - .004, .002], [radius - .0016, 0],
      [radius + .0012, 0], [radius + .0012, .0032], [radius - .0005, .0047],
    ] : [
      [0, .002], [radius * .52, .002], [radius * .58, .0028],
      [radius - .004, .0028], [radius - .0025, .001], [radius - .0016, 0],
      [radius + .0004, 0], [radius + .0012, .0008], [radius + .0012, .0032],
      [radius + .0007, .004], [radius - .0005, .0047],
    ]
    const bottom = end.map(([r, depth]) => new T.Vector2(r, depth))
    const top = end.map(([r, depth]) => new T.Vector2(r, height - depth)).reverse()
    return new T.LatheGeometry([...bottom, ...top], sides)
  })
  const paper = shaped('paper' + key, () => new T.CylinderGeometry(radius + .0002, radius + .0002, height - .012, sides, 1, true))
  place(g, new T.Mesh(metal, tinplate()), x, y, z, yaw)
  place(g, new T.Mesh(paper, side), x, y + height / 2, z, yaw)
}

// A block of tins: columns wide, levels high, a few short and none turned quite alike. Left end at x.
export function cans(g: T.Object3D, item: Goods | Ware, x: number, y: number, z: number, columns: number, levels: number, radius: number, height: number, seed: number) {
  const r = random(seed * 331 + columns)
  const side = 'sub' in item ? label(item, Math.PI * radius / (height - .012), 2) : print(item, 2)
  for (let i = 0; i < columns; i++) {
    const tall = Math.max(1, levels - (r() < .28 ? 1 : 0))
    const centre = x + i * (radius * 2 + .004) + radius
    for (let j = 0; j < tall; j++) {
      const base = y + .0003 + j * (height + .0002)
      const offset = (r() - .5) * .0012
      can(g, side, centre + offset, base, z + (r() - .5) * .003, radius, height, r() * 1.1 - .55)
    }
  }
}

// A soft-cornered box whose front and back, ends, and top and bottom are three separate sheets.
function block(size: [number, number, number], face: T.Material, end: T.Material, top: T.Material) {
  const geometry = shaped('block' + size, () => {
    const made = new RoundedBoxGeometry(...size, 1, Math.min(.003, Math.min(...size) * .2))
    const side = made.attributes.position.count / 6
    made.clearGroups()
    for (let i = 0; i < 3; i++) made.addGroup(i * side * 2, side * 2, i)
    return made
  })
  return new T.Mesh(geometry, [end, top, face])
}

const cards = new Map<string, T.MeshStandardMaterial>()
// The unprinted flaps of a carton or a parcel: paper grain, one seam down the middle and dirt.
function card(tone: string) {
  if (!cards.has(tone)) {
    const map = canvasMap(128, 96, c => {
      const r = random(tone.charCodeAt(1) + tone.charCodeAt(3) * 7)
      c.fillStyle = tone
      c.fillRect(0, 0, 128, 96)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 2 ? '#fff4d422' : '#2c1c0c24'
        c.fillRect(r() * 128, r() * 96, 1 + r() * 4, 1)
      }
      c.fillStyle = '#2c1c0c66'
      c.fillRect(0, 47, 128, 1.5)
      age(c, 128, 96, 77)
    })
    cards.set(tone, new T.MeshStandardMaterial({ map, roughness: .85 }))
  }
  return cards.get(tone)!
}

// Folded end flaps carry the short product name. Keep the broad lid unprinted.
function cartonEnd(item: Goods, aspect: number) {
  const w = Math.round(96 * aspect), key = item.name + ':' + w
  if (!cards.has(key)) {
    const map = canvasMap(w, 96, c => {
      c.fillStyle = item.ground
      c.fillRect(0, 0, w, 96)
      c.fillStyle = item.ink
      c.fillRect(0, 5, w, 4)
      c.fillRect(0, 87, w, 4)
      c.textAlign = 'center'
      c.font = 'bold 29px "KaiTi","Microsoft JhengHei",serif'
      c.fillText(item.name, w / 2, 41, w * .54)
      const fold = Math.min(46, w * .22)
      for (let i = 0; i < 2; i++) {
        c.fillStyle = '#39251230'
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(fold, 50)
        c.lineTo(0, 96)
        c.fill()
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      c.fillStyle = '#31180666'
      c.fillRect(fold, 49, w - 2 * fold, 2)
      c.fillStyle = '#fff2cd88'
      c.fillRect(fold, 48, w - 2 * fold, 1)
      age(c, w, 96, item.name.charCodeAt(0))
    })
    cards.set(key, new T.MeshStandardMaterial({ map, roughness: .81 }))
  }
  return cards.get(key)!
}

// Cartons stacked in courses, each knocked a little askew. Left end at x. A branded ware keeps its artwork all round.
export function packs(g: T.Object3D, item: Goods | Ware, x: number, y: number, z: number, columns: number, levels: number, size: [number, number, number], seed: number) {
  const r = random(seed * 577 + 2), [a, b, c] = size
  const plain = 'sub' in item
  const face = plain ? label(item, a / b) : print(item)
  const end = plain ? cartonEnd(item, c / b) : face
  const lid = plain ? card(item.ground) : face
  for (let i = 0; i < columns; i++) {
    const tall = levels - (r() < .3 ? 1 : 0)
    for (let j = 0; j < tall; j++)
      place(g, block(size, face, end, lid), x + i * (a + .006) + a / 2, y + j * (b + .0005) + b / 2 + .0003,
        z + (r() - .5) * .016, (r() - .5) * .06)
  }
}

// Flat oblong tins, paper wrapped, the rim of each lid showing.
export function flatTins(g: T.Object3D, x: number, y: number, z: number, count: number, seed: number) {
  const r = random(seed), face = label(goods.sardine, 3)
  for (let i = 0; i < count; i++) {
    const yaw = (r() - .5) * .2, high = y + i * .039
    place(g, block([.108, .033, .09], face, tinplate(), tinplate()), x, high + .0165, z, yaw)
    place(g, block([.102, .004, .084], tinplate(), tinplate(), tinplate()), x, high + .0352, z, yaw)
  }
}

// A square tea tin with a pushed-on lid.
export function teaTin(g: T.Object3D, x: number, y: number, z: number) {
  const face = label(goods.tea, 1.5), green = card(goods.tea.ground)
  place(g, block([.12, .08, .09], face, face, green), x, y + .04, z, -.07)
  place(g, block([.124, .018, .094], tinplate(), tinplate(), tinplate()), x, y + .0895, z, -.07)
}

let news: T.MeshStandardMaterial | undefined
// Old newspapers kept for wrapping, flat one on another and tied once round.
export function papers(g: T.Object3D, x: number, y: number, z: number, count: number, seed: number) {
  news ??= new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 192, c => {
    const r = random(52)
    c.fillStyle = '#c4b896'
    c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#2a241c'
    c.fillRect(12, 10, 232, 18)
    for (let col = 0; col < 6; col++) for (let row = 36; row < 184; row += 5) c.fillRect(12 + col * 40, row, 18 + r() * 16, 2)
    age(c, 256, 192, 53)
  }) })
  const r = random(seed)
  for (let i = 0; i < count; i++)
    place(g, block([.15, .006, .11], news, news, news), x + (r() - .5) * .012, y + i * .0063 + .003, z, (r() - .5) * .14)
  const high = count * .0063
  box(g, [x, y + high / 2 + .0006, z], [.0025, high + .0024, .126], '#8c7448')
}

// A parcel in brown paper, string round it both ways.
function parcel(g: T.Object3D, x: number, y: number, z: number, size: [number, number, number], tone: string, yaw: number) {
  const [a, b, c] = size, skin = card(tone), held = place(g, new T.Group(), x, y + b / 2 + .001, z, yaw)
  place(held, block(size, skin, skin, skin), 0, 0, 0)
  box(held, [a * .08, 0, 0], [.003, b + .0016, c + .0016], '#d0bc88')
  box(held, [0, b * .06, 0], [a + .0022, .003, c + .0022], '#d0bc88')
}

// What is put by on the highest board, set down side by side from x0 to x1; `keep` is left clear for what hangs there.
export function overstock(g: T.Object3D, x0: number, x1: number, y: number, z: number, keep: [number, number], seed: number) {
  const r = random(seed), tones = ['#8c6c44', '#a8875a', '#6c5438', '#9c927c']
  const roll = shaped('roll', () => new T.CylinderGeometry(.5, .5, 1, 14).rotateZ(Math.PI / 2))
  for (let x = x0, i = 0; x < x1 - .07; i++) {
    const kind = i % 4, wide = kind === 3 ? .09 : .08 + r() * .08, high = .05 + r() * .065, deep = .08 + r() * .045
    if (x + wide > keep[0] && x < keep[1]) { x = keep[1]; continue }
    if (x + wide > x1) break
    const mid = x + wide / 2
    if (kind === 1) {
      // Rolled cloth or matting, lying along the board.
      const cloth = card(tones[(i + 3) % 4])
      for (let k = 0; k < 2; k++) {
        const thick = .048 - k * .008
        place(g, new T.Mesh(roll, cloth), mid, y + thick / 2 + k * .0485, z).scale.set(wide - k * .012, thick, thick)
      }
    } else if (kind === 3) cans(g, goods.tea, x, y, z, 2, 2, .02, .05, seed + i)
    else parcel(g, mid, y, z, [wide - .006, high, deep], tones[(i * 3) % 4], (r() - .5) * .12)
    x += wide + .01 + r() * .025
  }
}

// Odds and ends left on a board of the tall case, standing on it between x0 and x1.
export function oddments(g: T.Object3D, x0: number, x1: number, y: number, z: number, deep: number, seed: number) {
  const r = random(seed), tones = ['#8c6c44', '#7c3424', '#a89878', '#34465c', '#7a5a30']
  for (let x = x0, i = 0; ; i++) {
    const wide = .03 + r() * .055, high = .025 + r() * .055
    if (x + wide > x1) break
    if (i % 3 === 2) can(g, label(goods.sweets, 2.5, 2), x + .019, y, z, .018, high + .01, r() - .5)
    else parcel(g, x + wide / 2, y, z, [wide, high, deep], tones[(i + seed) % 5], (r() - .5) * .08)
    x += Math.max(wide, .042) + .007 + r() * .018
  }
}
