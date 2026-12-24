import * as T from 'three'
import { person } from '../../../../../../components/characters/people'
import { Bag, inRect, random, type Rect, type XYZ } from './lot-9-kit'
import { fabric, sign, stain, type Paints } from './lot-9-paint'

// The corner store of the 1980s junction photograph (scene database P03): a long red Coca-Cola board with a red panel
// of white characters beside it, a dirty white canopy, a blue and white striped sheet down the west side, a red chest
// cooler and drink crates on the pavement, and the keeper. The lot faces -z: x 0 is its west corner, the wall is z 0.
// Copied from the photograph: board, canopy, sheet, cooler, crates, hanging bags and cards. Invented: the shop's name,
// the wording of plates and cards, the layout inside, the keeper's seat.
const RED = '#a9221b', IRON = '#4a4b46', RUST = '#8a5a3c', WOODEN = '#8a6c4a'
const AT = 1024
// A few pixels of the ground-shadow decal where it is about a quarter dark: an even veil when drawn out large.
const VEIL: Rect = [739, 959, 2, 2]

const lathe = (points: [number, number][], sides: number) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides)

// The board over the shop front and the canopy slung under it.
function boardAndCanopy(b: Bag, p: Paints) {
  const y = 3.0, h = .62, z = -.075
  // Timber backing, then the two enamelled sheets with a rolled edge all round.
  b.box(p.wood, 1.55, y, z + .03, 2.9, h + .06, .03, '#5d4a36')
  const sheets: [Rect, number, number][] = [[sign.drink, .13, 1.74], [sign.name, 1.93, 1.04]]
  for (const [rect, x0, w] of sheets) {
    b.box(p.metal, x0 + w / 2, y, z, w, h, .018, RED)
    b.panel(p.signs, rect, AT, w - .012, h - .012, { at: [x0 + w / 2, y, z - .0105], turn: [0, Math.PI, 0] })
    for (const s of [-1, 1]) { b.box(p.metal, x0 + w / 2, y + s * h / 2, z - .004, w + .012, .014, .034, '#7d1a15'); b.box(p.metal, x0 + w / 2 + s * w / 2, y, z - .004, .014, h, .034, '#7d1a15') }
    for (const sx of [.04, w - .04]) for (const sy of [-1, 1]) b.put(p.metal, new T.SphereGeometry(.009, 6, 4), { at: [x0 + sx, y + sy * (h / 2 - .04), z - .012], tint: RUST })
  }
  // Canopy: canvas laced to a pipe frame, sagging between three ribs, with a short valance at the front rail.
  const wide = 3.0, top: XYZ = [1.55, 2.64, -.1], out = 1.0, fall = .36
  const bay = (u: number) => Math.abs(Math.sin(u * Math.PI * 2))
  b.panel(p.cloth, fabric.canopy, AT, wide, 1, { at: [0, 0, 0] }, [32, 8], (u, v, q) => {
    q.set(top[0] + (.5 - u) * wide, top[1] - v * fall - bay(u) * Math.sin(v * Math.PI) * .045 + Math.sin(u * 23) * .004, top[2] - v * out)
  })
  b.panel(p.cloth, [0, 196, 512, 60], AT, wide, .2, { at: [0, 0, 0] }, [32, 2], (u, v, q) => {
    q.set(top[0] + (.5 - u) * wide, top[1] - fall - v * .2, top[2] - out - .012 - Math.sin(u * 40) * .012 * v - bay(u) * .01)
  })
  const railY = top[1] - fall + .012, railZ = top[2] - out
  b.rod(p.metal, [.05, railY, railZ], [3.05, railY, railZ], .016, IRON)
  b.rod(p.metal, [.05, top[1] + .012, top[2]], [3.05, top[1] + .012, top[2]], .016, IRON)
  for (const x of [.06, 1.55, 3.04]) {
    b.rod(p.metal, [x, top[1] + .012, top[2]], [x, railY, railZ], .014, IRON)
    if (x !== 1.55) b.rod(p.metal, [x, 3.42, -.02], [x, railY, railZ], .008, RUST, 6)
  }
  return { railY: railY - .02, railZ }
}

// The striped sheet let down along the west side against sun and rain, roped to the rib above and a brick below.
function sideSheet(b: Bag, p: Paints, railY: number) {
  const long = .92, high = 1.95, x = .075
  b.panel(p.cloth, fabric.stripes, AT, long, high, {}, [14, 12], (u, v, q) => {
    const fold = Math.sin(u * Math.PI * 5) * .03 * (.3 + v * .7) + Math.sin(u * 3 + v * 4) * .016
    q.set(x + fold + v * .03, railY + .2 - .12 - v * high - Math.sin(u * Math.PI) * .03 * v, -.14 - u * long)
  })
  for (const z of [-.16, -.6, -1.04]) b.rod(p.wood, [x, railY + .2, z], [x, railY + .06, z], .004, '#b5ac92', 5)
  b.rod(p.wood, [x + .06, .32, -1.02], [x + .12, .07, -.95], .004, '#b5ac92', 5)
  b.box(p.render, x + .13, .035, -.93, .2, .07, .1, '#8a5240', [0, .3, 0])
}

// A chest cooler of red enamel with a sliding steel lid, standing on a black plinth. Built about its own middle.
function cooler(b: Bag, p: Paints) {
  const w = 1.0, h = .72, d = .56, foot = .1
  b.box(p.metal, 0, foot / 2, 0, w - .08, foot, d - .08, '#26272a')
  b.box(p.metal, 0, foot + h / 2, 0, w, h, d, RED)
  b.panel(p.signs, sign.coolerFront, AT, w - .01, h - .01, { at: [0, foot + h / 2, -d / 2 - .002], turn: [0, Math.PI, 0] })
  for (const s of [-1, 1]) b.panel(p.signs, sign.coolerSide, AT, d - .01, h - .01, { at: [s * (w / 2 + .002), foot + h / 2, 0], turn: [0, s * Math.PI / 2, 0] })
  // Bright trim round the top, then the two lid leaves, one slid a little over the other.
  b.box(p.metal, 0, foot + h + .012, 0, w + .012, .024, d + .012, '#b9bbb6')
  b.box(p.metal, -.24, foot + h + .03, 0, .5, .014, d - .05, '#d2d4cf')
  b.box(p.metal, .2, foot + h + .044, 0, .56, .014, d - .05, '#c6c8c3')
  for (const x of [-.4, .4]) b.box(p.metal, x, foot + h + (x < 0 ? .045 : .059), 0, .03, .016, .2, '#3a3a38')
  // Compressor grille low on the east end.
  for (let i = 0; i < 6; i++) b.box(p.metal, w / 2 + .004, foot + .08 + i * .03, .06, .006, .012, .26, '#2a2a28')
}

// A 24 bottle crate about its own base centre: slatted sides, the maker's name along the long faces.
const crateSize = { w: .46, h: .27, d: .31 }
function crate(b: Bag, p: Paints, yellow: boolean) {
  const { w, h, d } = crateSize, tint = yellow ? '#c79a26' : '#a3261d', dark = yellow ? '#9a7418' : '#7a1c16'
  b.box(p.wood, 0, .012, 0, w - .01, .024, d - .01, dark)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(p.wood, sx * (w / 2 - .014), h / 2, sz * (d / 2 - .014), .028, h, .028, dark)
  for (const s of [-1, 1]) {
    b.box(p.wood, 0, h - .05, s * (d / 2 - .008), w - .03, .1, .014, tint); b.box(p.wood, 0, .07, s * (d / 2 - .008), w - .03, .07, .014, tint)
    b.box(p.wood, s * (w / 2 - .008), h - .05, 0, .014, .1, d - .03, tint); b.box(p.wood, s * (w / 2 - .008), .07, 0, .014, .07, d - .03, tint)
    b.panel(p.signs, [(yellow ? sign.crateYellow : sign.crateRed)[0], (yellow ? sign.crateYellow : sign.crateRed)[1], 256, 58], AT, w - .04, .096, { at: [0, h - .05, s * (d / 2 + .0005)], turn: [0, s < 0 ? Math.PI : 0, 0] })
  }
  // Dividers that keep the bottles apart.
  for (let i = 1; i < 6; i++) b.box(p.wood, -w / 2 + i * w / 6, h * .6, 0, .005, .05, d - .04, dark)
}

// Crates stacked at the east end, the top ones full, and where every bottle stands.
function crates(b: Bag, p: Paints) {
  const r = random(31), bottles: { p: XYZ, tint: string, turn: number }[] = []
  const stacks: [number, number, number, number, boolean[]][] = [[2.5, -.78, .04, 3, [false, true, false]], [2.52, -.42, -.03, 4, [true, false, false, true]], [1.98, -.74, .12, 2, [true, true]]]
  for (const [x, z, turn, count, yellows] of stacks) for (let i = 0; i < count; i++) {
    b.within([x + (r() - .5) * .02, .02 + i * (crateSize.h + .004), z + (r() - .5) * .02], turn + (r() - .5) * .05, () => {
      crate(b, p, yellows[i])
      if (i === count - 1) for (let col = 0; col < 6; col++) for (let row = 0; row < 4; row++) {
        if (r() < .16) continue
        const at = new T.Vector3(-.19 + col * .076, .026, -.108 + row * .072).applyMatrix4(b.frame)
        bottles.push({ p: [at.x, at.y, at.z], tint: r() < .7 ? '#5d7a5a' : '#6a4a2a', turn: r() * 6 })
      }
    })
  }
  // Bottles are placed in the lot's frame, so they are added outside the crates' frames.
  const bottle = lathe([[0, 0], [.027, 0], [.03, .012], [.03, .1], [.026, .13], [.014, .19], [.013, .228], [.016, .234], [0, .24]], 7)
  b.many(p.bottle, bottle, bottles)
  // Crown caps on some.
  b.many(p.metal, new T.CylinderGeometry(.0155, .0155, .008, 8), bottles.filter((_, i) => i % 3 !== 1).map(one => ({ p: [one.p[0], one.p[1] + .243, one.p[2]] as XYZ, tint: i3(one.turn) })))
}
const i3 = (n: number) => ['#b9231c', '#d9d6cc', '#c79a26'][Math.floor(n) % 3]

// Things strung from the canopy's front rail: thin red carrier bags, strips of snack packets and price cards.
function hangings(b: Bag, p: Paints, railY: number, railZ: number) {
  const r = random(9)
  const bag = inRect(lathe([[0, -.3], [.07, -.29], [.1, -.23], [.085, -.15], [.03, -.07], [.008, -.03], [.004, 0]], 10), sign.plain)
  bag.scale(1, 1, .55)
  for (let i = 0; i < 7; i++) {
    const x = .42 + i * .38 + (r() - .5) * .08, drop = .1 + r() * .16, kind = [0, 1, 2, 1, 0, 2, 1][i]
    b.rod(p.wood, [x, railY, railZ + .01], [x, railY - drop, railZ + .01], .0025, '#b5ac92', 4)
    if (kind === 0) for (let k = 0; k < 3; k++) b.put(p.signs, bag.clone(), { at: [x + (k - 1) * .05, railY - drop + .01 - k * .02, railZ + .01 + (k - 1) * .03], turn: [0, r() * 3, (k - 1) * .2], tint: k === 1 ? '#d8d2c0' : '#c43a30', fixedUV: true })
    else if (kind === 1) b.panel(p.signs, sign.packets, AT, .25, .36, { at: [x, railY - drop - .18, railZ + .01], turn: [0, Math.PI + (r() - .5) * .7, 0] }, [4, 5], (u, v, q) => { q.z += Math.sin(v * 9 + i) * .012 + Math.sin(u * 7) * .008 })
    else b.panel(p.signs, sign.cards[Math.floor(r() * 4)], AT, .16, .24, { at: [x, railY - drop - .12, railZ + .01], turn: [0, Math.PI + (r() - .5) * .5, (r() - .5) * .1] }, [1, 3], (u, v, q) => { q.z += v * v * .015 })
  }
}

// The room behind the open front: shelves of tins and packets, a glazed counter with sweet jars, a tube overhead.
function inside(b: Bag, p: Paints) {
  const r = random(57), deep = 2.3, shade = '#5a564b', floor = '#6a665b'
  b.box(p.render, 1.55, .045, deep / 2 + .1, 2.7, .09, deep + .2, floor)
  b.box(p.render, 1.55, 1.6, deep + .06, 2.7, 3.1, .12, shade)
  b.box(p.render, 1.55, 3.1, deep / 2, 2.7, .1, deep, '#5f5b50')
  // The shade of the shop. Nothing here casts a shadow, so the dimness of a room lit only through its open front
  // is laid in as three thin veils of dark across it, each seen from the street only: whatever stands further
  // back is seen through more of them. The veil is an even patch from the edge of the ground-shadow decal.
  for (const z of [.3, 1.05, 1.8]) b.panel(p.stains, VEIL, AT, 2.7, 2.96, { at: [1.55, 1.57, z], turn: [0, Math.PI, 0] })
  // A doorway to the back room, hung with a faded cloth.
  b.box(p.glass, 2.52, 1.08, deep - .012, .62, 1.98, .02, '#30302c')
  b.panel(p.cloth, fabric.towel, AT, .6, 1.5, { at: [2.52, 1.34, deep - .03], turn: [0, Math.PI, 0], tint: '#7a8c9a' }, [6, 4], (u, v, q) => { q.z += Math.sin(u * 12) * .015 })
  // Shelves on the back wall and along the west wall, crowded with stock.
  const stock: { p: XYZ, tint: string, size: XYZ, turn: number }[] = [], tins: typeof stock = []
  const colours = ['#7a2a22', '#9a8236', '#2f4a5a', '#465c3e', '#94683a', '#a8a290', '#5a3046', '#8f8a78', '#24382e', '#a39a80', '#6a5a48']
  const fill = (from: XYZ, along: XYZ, long: number, turn: number) => {
    for (let s = 0; s < long;) {
      const w = .07 + r() * .09, h = .1 + r() * .16, tin = r() < .4, tint = colours[Math.floor(r() * colours.length)]
      const at: XYZ = [from[0] + along[0] * (s + w / 2), from[1] + h / 2, from[2] + along[2] * (s + w / 2)]
      ;(tin ? tins : stock).push({ p: at, tint, size: tin ? [w * .9, h, w * .9] : [w, h, .09 + r() * .06], turn })
      // A second row stacked on the first now and then.
      if (!tin && r() < .3 && h < .16) stock.push({ p: [at[0], at[1] + h, at[2]], tint: colours[Math.floor(r() * colours.length)], size: [w, h, .1], turn })
      s += w + .008 + (r() < .1 ? .08 : 0)
    }
  }
  for (let row = 0; row < 5; row++) {
    const y = .78 + row * .42
    b.box(p.wood, 1.2, y, deep - .14, 2.0, .028, .26, WOODEN); fill([.24, y + .014, deep - .16], [1, 0, 0], 1.9, 0)
    b.box(p.wood, .34, y, 1.15, .26, .028, 1.5, WOODEN); fill([.36, y + .014, .45], [0, 0, 1], 1.4, Math.PI / 2)
  }
  for (const x of [.22, 1.2, 2.18]) b.box(p.wood, x, 1.5, deep - .14, .03, 2.2, .24, '#6f5538')
  for (const z of [.42, 1.88]) b.box(p.wood, .34, 1.5, z, .24, 2.2, .03, '#6f5538')
  b.many(p.signs, inRect(new T.BoxGeometry(1, 1, 1), sign.label), stock)
  b.many(p.signs, inRect(new T.CylinderGeometry(.5, .5, 1, 12), sign.label), tins)
  // The counter: a timber case with a glass front, cigarette packets inside, sweet jars and a balance on top.
  b.within([2.2, .09, .5], 0, () => {
    const w = 1.0, h = .86, d = .48
    b.box(p.wood, 0, h, 0, w + .04, .03, d + .04, '#6a4f34'); b.box(p.wood, 0, .06, 0, w, .12, d, '#4f3b28'); b.box(p.wood, 0, h / 2, d / 2 - .01, w, h, .02, '#5e4630')
    for (const s of [-1, 1]) { b.box(p.wood, s * (w / 2 - .02), h / 2, 0, .04, h, d, '#6a4f34'); b.box(p.wood, 0, h / 2 + s * .22, -d / 2 + .012, w - .08, .03, .024, '#6a4f34') }
    b.box(p.wood, 0, .47, 0, w - .08, .016, d - .06, '#8a7150')
    b.box(p.glass, 0, .47, -d / 2 + .006, w - .08, .64, .006, '#8fa3a2')
    const packs: { p: XYZ, tint: string, size: XYZ }[] = []
    for (const y of [.13, .49]) for (let i = 0; i < 11; i++) for (let k = 0; k < 2; k++) packs.push({ p: [-.42 + i * .083, y + .045 + k * .09, -.12], tint: ['#8a2a22', '#a8a290', '#2f4a5a', '#94803a', '#24382e'][(i + k * 2) % 5], size: [.075, .088, .12] })
    b.many(p.signs, inRect(new T.BoxGeometry(1, 1, 1), sign.label), packs)
    // Sweet jars: glass, the sweets inside, a red screw lid.
    const jars: { p: XYZ, tint: string }[] = [], fills: { p: XYZ, tint: string }[] = [], lids: { p: XYZ, tint: string }[] = []
    for (let i = 0; i < 4; i++) { const at: XYZ = [-.38 + i * .17, h + .015, -.08 + (i % 2) * .05]; jars.push({ p: at, tint: '#d9e6dc' }); fills.push({ p: at, tint: ['#c98a3a', '#e8dcc0', '#8a3a2a', '#d9b24a'][i] }); lids.push({ p: [at[0], at[1] + .225, at[2]], tint: '#a8281f' }) }
    b.many(p.signs, inRect(lathe([[0, .004], [.062, .004], [.066, .02], [.066, .12 + .02], [0, .15]], 12), sign.plain), fills)
    b.many(p.bottle, lathe([[0, 0], [.07, 0], [.075, .02], [.075, .17], [.055, .2], [.055, .225], [0, .225]], 12), jars)
    b.many(p.metal, new T.CylinderGeometry(.058, .058, .022, 12), lids)
    // A cash tin and a stack of papers at the keeper's end.
    b.box(p.metal, .36, h + .06, .04, .2, .09, .15, '#5a6a5c'); b.put(p.signs, inRect(new T.BoxGeometry(.24, .07, .3), sign.paperStack), { at: [.3, h + .05, -.3 + .22], fixedUV: true, turn: [0, .2, 0] })
  })
  // Tube light on a batten under the ceiling, a calendar and a tin plate on the east wall.
  b.box(p.metal, 1.4, 2.93, 1.0, 1.26, .04, .07, '#d8d6cc'); b.put(p.signs, inRect(new T.CylinderGeometry(.018, .018, 1.2, 8).rotateZ(Math.PI / 2), sign.tube), { at: [1.4, 2.89, 1.0], fixedUV: true })
  b.panel(p.signs, sign.calendar, AT, .3, .15, { at: [2.888, 1.9, 1.5], turn: [0, -Math.PI / 2, 0] }); b.panel(p.signs, [674, 440, 100, 80], AT, .26, .3, { at: [2.887, 1.66, 1.5], turn: [0, -Math.PI / 2, 0] })
  b.panel(p.signs, sign.plateSmoke, AT, .4, .3, { at: [2.888, 2.2, .7], turn: [0, -Math.PI / 2, 0] })
}

// Loose things on the pavement: cartons, newspapers on an upturned crate, a bucket, a broom, a stool.
function pavementGoods(b: Bag, p: Paints) {
  const carton = (x: number, y: number, z: number, w: number, h: number, d: number, turn: number) => {
    b.put(p.signs, inRect(new T.BoxGeometry(w, h, d), sign.carton), { at: [x, y + h / 2, z], turn: [0, turn, 0], fixedUV: true })
  }
  carton(.34, 0, -.5, .4, .3, .34, .08); carton(.33, .3, -.5, .38, .26, .32, -.1); b.within([.36, 0, -.14], .2, () => { crate(b, p, true) })
  b.put(p.signs, inRect(new T.BoxGeometry(.3, .1, .4), sign.paperStack), { at: [.36, crateSize.h + .05, -.14], turn: [0, .25, 0], fixedUV: true })
  // Galvanised bucket and a grass broom against the east pier.
  b.put(p.metal, lathe([[0, 0], [.1, 0], [.13, .24], [.135, .245], [.125, .245], [.095, .012], [0, .012]], 14), { at: [2.95, 0, -.3], tint: '#aeb2ae' })
  b.rod(p.wood, [2.98, .08, -.62], [3.04, 1.35, -.08], .012, '#b59a5c', 6)
  b.put(p.wood, new T.ConeGeometry(.09, .3, 8, 1, true), { at: [2.972, .2, -.64], turn: [-.4, 0, .04], tint: '#a08a4c' })
  // The keeper's stool: round timber seat on four splayed legs.
  b.put(p.wood, new T.CylinderGeometry(.15, .15, .03, 14), { at: [1.72, .465, -.08], tint: '#7a5c3a' })
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .6; b.rod(p.wood, [1.72 + Math.cos(a) * .09, .45, -.08 + Math.sin(a) * .09], [1.72 + Math.cos(a) * .15, 0, -.08 + Math.sin(a) * .15], .014, '#6a4e30', 6) }
}

export function store(b: Bag, p: Paints) {
  const { railY, railZ } = boardAndCanopy(b, p)
  sideSheet(b, p, railY)
  b.within([1.14, 0, -.5], 0, () => cooler(b, p))
  crates(b, p)
  hangings(b, p, railY, railZ)
  inside(b, p)
  pavementGoods(b, p)
  // The dark where things stand on the pavement.
  const under = (x: number, z: number, w: number, d: number) => b.panel(p.stains, stain.shadow, AT, w, d, { at: [x, .004, z], turn: [-Math.PI / 2, 0, 0] })
  under(1.14, -.5, 1.7, 1.2); under(2.5, -.6, 1.0, 1.3); under(1.98, -.74, 1.0, .85); under(.34, -.38, .85, 1.2); under(2.95, -.3, .55, .55); under(1.72, -.08, .7, .7)
  // Tin plate on the east pier and pasted bills beside it.
  b.box(p.metal, 2.96, 1.78, -.008, .25, .17, .004, '#8a6a2c')
  b.panel(p.signs, sign.plateIce, AT, .24, .16, { at: [2.96, 1.78, -.0105], turn: [0, Math.PI, 0] })
  b.panel(p.signs, sign.bills, AT, .24, .3, { at: [2.96, 1.3, -.003], turn: [0, Math.PI, 0] })
  // The keeper sits on his stool between cooler and crates, hands on his knees, watching the road.
  const keeper = person('keeper', { top: '#d7d3c6', bottom: '#3a3a40', vest: 'trousers' })
  keeper.model.position.set(1.72, 0, -.08)
  keeper.model.rotation.y = .25
  keeper.model.userData.settle = () => {
    const { bones, model } = keeper
    bones.hips.position.y -= .42
    for (const side of ['L', 'R'] as const) { bones[`hip${side}`].rotation.x = 1.48; bones[`knee${side}`].rotation.x = -1.42 }
    bones.torso.rotation.x = -.14
    bones.head.rotation.y = -.35
    model.updateMatrixWorld(true)
    keeper.reach('L', model.localToWorld(new T.Vector3(-.17, .58, -.34))); keeper.reach('R', model.localToWorld(new T.Vector3(.17, .58, -.34)))
  }
  b.group.add(keeper.model)
}
