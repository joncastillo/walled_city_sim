import * as T from 'three'
import { Bag, inRect, random, type Rect, type XYZ } from './lot-9-kit'
import { fabric, sign, stain, type Paints } from './lot-9-paint'
import { IRON, RUST, TRIM, WALL, corrugated, lot, mark, solids, tins, topOf, windowFit } from './lot-9-shell'

// The street front above the shop: two piers the full height, and at every floor an open verandah with its own
// balustrade, door, window, washing and clutter. The first floor sits within the piers; from the second floor up the
// slabs stand out 0.55 m, as the later floors of these buildings did (public/references/study-5.jpg). Which family
// did what to which floor is invented.
const AT = 1024, OUT = .55, BACK = 1.25

type Floor = { y: number, out: number, rail: 'wall' | 'bars' | 'sheet' | 'half', paint: string, railPaint: string, seed: number }
const floors: Floor[] = [
  ['wall', '#a9b59c', '#5d6f5a'], ['bars', '#c2b79a', '#4f6a5c'], ['sheet', '#9fb0b3', '#6d7f6a'], ['bars', '#bfae90', '#3f4844'],
  ['half', '#a9b59c', '#6a5a48'], ['bars', '#b9b3a2', '#4f6a5c'], ['sheet', '#c2b79a', '#5a6a78'], ['half', '#9fb0b3', '#4a4b46'],
].map(([rail, paint, railPaint], i) => ({ y: lot.ground + i * lot.storey, out: i ? OUT : 0, rail: rail as Floor['rail'], paint, railPaint, seed: 300 + i * 17 }))

// One hung garment: a cut-out panel that bellies a little, its top edge on the line.
const cuts: [Rect, number, number][] = [[fabric.shirt, .6, .62], [fabric.vest, .46, .56], [fabric.trousers, .44, .92], [fabric.towel, .42, .68], [fabric.sheet, 1.05, 1.0], [fabric.shorts, .44, .36]]
const dyes = ['#e9e6dc', '#e9e6dc', '#b9c6d6', '#d9b3b0', '#8fa0b8', '#c9c2a2', '#6a7a94', '#d6cfa0', '#a84a40', '#e9e6dc', '#4f5a6a', '#b0c2a8']
function garment(b: Bag, p: Paints, kind: number, at: XYZ, turn: number, tint: string, seed: number) {
  const [rect, w, h] = cuts[kind]
  b.panel(p.cloth, rect, AT, w, h, { at: [at[0], at[1] - h / 2, at[2]], turn: [0, turn, 0], tint }, [6, 6], (u, v, q) => {
    q.z += Math.sin(u * 5 + seed) * .03 * v + Math.sin(v * 4 + seed * 2) * .018; q.x += Math.sin(seed + v * 2) * .02 * v
  })
}

// A bamboo pole with washing threaded on it. It runs from `from` to `to`; garments hang square to the pole.
function washing(b: Bag, p: Paints, from: XYZ, to: XYZ, seed: number, load = 1) {
  const r = random(seed), a = new T.Vector3(...from), c = new T.Vector3(...to), long = a.distanceTo(c), turn = Math.atan2(-(c.z - a.z), c.x - a.x)
  b.rod(p.wood, from, to, .017, '#b39a58', 6)
  for (let s = .12 + r() * .1; s < long - .3;) {
    const kind = Math.floor(r() * cuts.length), w = cuts[kind][1]
    if (s + w > long) break
    const at = a.clone().lerp(c, (s + w / 2) / long)
    if (r() < load) garment(b, p, kind, [at.x, at.y - .01, at.z], turn + (r() < .5 ? Math.PI : 0), dyes[Math.floor(r() * dyes.length)], seed + s * 9)
    s += w * (.75 + r() * .3) + .04
  }
}

// The balustrade along the front edge and its two short returns, about the floor's own frame (y 0 is the slab top).
function balustrade(b: Bag, p: Paints, f: Floor) {
  const z = -f.out + .05, x0 = f.out ? .03 : lot.pier, x1 = lot.w - x0, wide = x1 - x0, mid = lot.w / 2, tint = f.railPaint
  const bars = (y0: number, y1: number, gap: number) => {
    const n = Math.round(wide / gap)
    for (let i = 0; i <= n; i++) b.box(p.metal, x0 + i * wide / n, (y0 + y1) / 2, z, .014, y1 - y0, .014, tint)
    if (f.out) for (const x of [x0, x1]) for (let i = 1; i < 5; i++) b.box(p.metal, x, (y0 + y1) / 2, z + i * (f.out - .05) / 5, .014, y1 - y0, .014, tint)
  }
  const rails = (y: number, deep = .04) => {
    b.box(p.metal, mid, y, z, wide + .03, .03, deep, tint)
    if (f.out) for (const x of [x0, x1]) b.box(p.metal, x, y, z + (f.out - .05) / 2 + .01, deep, .029, f.out - .06, tint)
  }
  if (f.rail === 'wall') {
    // A rendered parapet with a rounded coping; rain has drawn the dirt of the coping down its face.
    b.box(p.render, mid, .46, z + .03, wide, .92, .11, WALL); b.box(p.render, mid, .95, z + .025, wide + .02, .07, .18, TRIM)
    mark(b, p, stain.streaks, [mid - .5, .5, z - .027], 1.5, .9, Math.PI); mark(b, p, stain.lime, [mid + .8, .45, z - .028], .9, .9, Math.PI)
    return
  }
  if (f.rail === 'half') {
    b.box(p.render, mid, .26, z + .02, wide, .52, .1, WALL); b.box(p.render, mid, .54, z + .02, wide + .02, .05, .15, TRIM)
    if (f.out) for (const x of [x0 + .035, x1 - .035]) b.box(p.render, x, .26, z + f.out / 2 + .04, .09, .519, f.out - .1, WALL)
    mark(b, p, stain.streaksB, [mid, .25, z - .032], wide - .2, .55, Math.PI)
    bars(.565, 1.02, .12); rails(1.03, .05)
    return
  }
  bars(.06, 1.02, f.rail === 'sheet' ? .34 : .115); rails(.05); rails(1.03, .05)
  if (f.rail === 'bars') { rails(.82); for (let i = 0; i < 12; i++) b.put(p.metal, new T.TorusGeometry(.07, .006, 4, 12), { at: [x0 + .14 + i * (wide - .28) / 11, .925, z], tint }) }
  else {
    // Corrugated sheet wired inside the bars for privacy, rusting from its lower edge.
    b.put(p.metal, corrugated(wide - .04, .78), { at: [mid, .47, z + .022], turn: [0, Math.PI, 0], tint: f.seed % 2 ? '#9a9c94' : '#8a9aa0' })
    mark(b, p, stain.rust, [mid, .36, z + .008], wide - .1, .55, Math.PI)
  }
}

// The wall at the back of a verandah: a door and a steel window, a tube light, a meter and what the tenants keep.
function backWall(b: Bag, p: Paints, f: Floor) {
  const r = random(f.seed), flip = f.seed % 2 === 0, high = lot.storey - .14
  const doorX = flip ? .55 : 1.95, winX = flip ? 1.55 : .5, winW = 1.05
  const holes = [{ s0: doorX, s1: doorX + .78, y0: 0, y1: 2.02 }, { s0: winX, s1: winX + winW, y0: .92, y1: 2.02 }]
  for (const [s0, s1, y0, y1] of solids(lot.wall, lot.w - lot.wall - .016, 0, high, holes)) b.box(p.render, (s0 + s1) / 2, (y0 + y1) / 2, BACK + .075, s1 - s0, y1 - y0, .15, f.paint)
  // The lower wall was painted a darker dado, now scuffed.
  b.within([winX + winW / 2, 1.47, BACK], 0, () => windowFit(b, p, winW, 1.1, { cols: 3, rows: 2, frame: f.railPaint, open: r() < .35 }))
  const open = r() < .4, leaf = ['#5f7a66', '#7a5a3c', '#5a6a80', '#8a8372'][Math.floor(r() * 4)]
  b.box(p.glass, doorX + .39, 1.01, BACK + .14, .78, 2.02, .01, '#141618')
  if (!open) {
    b.box(p.wood, doorX + .39, 1.0, BACK + .09, .74, 1.98, .035, leaf)
    for (const y of [.5, 1.45]) b.box(p.wood, doorX + .39, y, BACK + .07, .52, y < 1 ? .6 : .7, .012, new T.Color(leaf).multiplyScalar(.82))
    b.put(p.metal, new T.SphereGeometry(.022, 8, 6), { at: [doorX + (flip ? .68 : .1), 1.02, BACK + .055], tint: '#b9a45a' })
  } else b.panel(p.cloth, fabric.towel, AT, .74, 1.7, { at: [doorX + .39, 1.15, BACK + .1], turn: [0, Math.PI, 0], tint: dyes[2 + Math.floor(r() * 8)] }, [6, 3], (u, v, q) => { q.z += Math.sin(u * 13) * .02 })
  for (const s of [0, 1]) b.box(p.wood, doorX + s * .78, 1.01, BACK + .06, .045, 2.02, .09, '#5a4a38')
  b.box(p.wood, doorX + .39, 2.04, BACK + .06, .86, .045, .09, '#5a4a38')
  // Tube light over the door, a meter box with its conduit, sometimes a shrine shelf painted red.
  b.box(p.metal, doorX + .39, 2.2, BACK - .03, .66, .04, .05, '#d8d6cc')
  b.put(p.signs, inRect(new T.CylinderGeometry(.014, .014, .6, 6).rotateZ(Math.PI / 2), sign.tube), { at: [doorX + .39, 2.165, BACK - .035], fixedUV: true })
  const mx = flip ? 2.72 : .38
  b.box(p.metal, mx, 1.7, BACK - .05, .22, .3, .1, '#6a6a64'); b.rod(p.metal, [mx, 1.85, BACK - .02], [mx, high, BACK - .02], .012, '#6a6a64', 5)
  if (r() < .6) { b.box(p.wood, flip ? 2.45 : .62, 1.3, BACK - .07, .26, .02, .14, '#a8281f'); b.box(p.wood, flip ? 2.45 : .62, 1.42, BACK - .012, .26, .24, .02, '#a8281f') }
  mark(b, p, stain.foot, [lot.w / 2, .3, BACK - .004], 2.6, .6, Math.PI, '#bbbbbb')
  mark(b, p, stain.soot, [lot.w / 2, high - .35, BACK - .005], 2.6, .7, Math.PI, '#999999')
}

// What stands about on a verandah floor: stools, buckets, boxes, a mop, plants.
function clutter(b: Bag, p: Paints, f: Floor) {
  const r = random(f.seed + 5), z0 = -f.out + .2
  for (let i = 0; i < 4; i++) {
    const x = .5 + r() * 2.1, z = z0 + .15 + r() * (BACK - z0 - .45), kind = Math.floor(r() * 4)
    if (kind === 0) b.put(p.metal, new T.CylinderGeometry(.13, .1, .26, 12, 1, true), { at: [x, .13, z], tint: ['#a3261d', '#4f7a9a', '#aeb2ae'][Math.floor(r() * 3)] })
    else if (kind === 1) b.put(p.signs, cartonGeo(.4, .3, .32), { at: [x, .15, z], turn: [0, r(), 0], fixedUV: true })
    else if (kind === 2) { b.box(p.wood, x, .4, z, .3, .03, .3, '#8a6c4a'); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(p.wood, x + s * .12, .2, z + t * .12, .03, .4, .03, '#7a5c3a') }
    else { b.rod(p.wood, [x, 0, z], [x + .1, 1.3, BACK - .02], .012, '#b39a58', 5); b.put(p.cloth, inRect(new T.ConeGeometry(.07, .22, 7), fabric.tarp), { at: [x, .1, z], tint: '#c9c2b2', fixedUV: true }) }
  }
  if (f.rail === 'wall' || f.rail === 'half') tins(b, p, [.5 + r() * .8, f.rail === 'wall' ? .985 : .565, -f.out + .08], 3, f.seed)
  else tins(b, p, [.4 + r() * 1.2, .01, -f.out + .2], 2 + Math.floor(r() * 2), f.seed)
  // A bird cage hung from the slab above on some floors.
  if (r() < .5) {
    const x = .6 + r() * 1.8, y = 1.85, z = -f.out + .3
    b.rod(p.metal, [x, y + .22, z], [x, lot.storey - .15, z], .003, IRON, 4)
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.rod(p.wood, [x + Math.cos(a) * .11, y - .14, z + Math.sin(a) * .11], [x + Math.cos(a) * .11, y + .14, z + Math.sin(a) * .11], .003, '#a88a4c', 4) }
    b.put(p.wood, new T.CylinderGeometry(.115, .115, .02, 12), { at: [x, y - .14, z], tint: '#8a6c3a' }); b.put(p.wood, new T.SphereGeometry(.115, 12, 5, 0, 6.3, 0, 1.57), { at: [x, y + .14, z], size: [1, .7, 1], tint: '#a88a4c' })
  }
}
const cartonGeo = (w: number, h: number, d: number) => inRect(new T.BoxGeometry(w, h, d), sign.carton)

function floor(b: Bag, p: Paints, f: Floor) {
  const r = random(f.seed + 11), inner = lot.w - 2 * lot.pier
  b.within([0, f.y, 0], 0, () => {
    // Slab between the piers, then the part that stands out past them with a rendered edge beam.
    b.box(p.render, lot.w / 2, -.07, (BACK + lot.pier) / 2 + .2, inner + .15, .139, BACK + .4 - lot.pier, '#8f897a')
    b.box(p.render, lot.w / 2, -.07, lot.pier / 2 - .001, inner - .002, .14, lot.pier, '#8f897a')
    if (f.out) {
      b.box(p.render, lot.w / 2, -.071, -f.out / 2, lot.w - .004, .142, f.out, '#8f897a')
      b.box(p.render, lot.w / 2, -.13, -f.out + .04, lot.w + .02, .3, .09, TRIM)
      for (const x of [.045, lot.w - .045]) { b.box(p.render, x, -.13, -f.out / 2 + .04, .09, .299, f.out - .09, TRIM); b.box(p.render, x, -.42, -.12, .16, .3, .24, TRIM) }
      mark(b, p, stain.streaksB, [.9 + r() * 1.2, -.14, -f.out - .0055], 1.3, .3, Math.PI); mark(b, p, stain.moss, [lot.w / 2, -.2, -f.out - .006], 2.9, .2, Math.PI, '#aaaaaa')
    } else b.box(p.render, lot.w / 2, -.2, .05, inner + .01, .4, .1, TRIM)
    balustrade(b, p, f)
    backWall(b, p, f)
    clutter(b, p, f)
    // Washing: a pole slung under the slab above along the front, and poles pushed out over the street.
    const lineZ = -f.out + .22
    washing(b, p, [.32, 2.2, lineZ], [lot.w - .32, 2.17, lineZ], f.seed + 1, .85)
    for (const x of [.34, lot.w - .34]) b.rod(p.wood, [x, 2.2, lineZ], [x, lot.storey - .14, lineZ], .003, '#b5ac92', 4)
    if (f.out) for (let i = 0; i < 2; i++) {
      if (r() < .25) continue
      const x = .7 + i * 1.5 + r() * .4, tip = -1.18
      washing(b, p, [x, 1.06, -f.out + .3], [x + (r() - .5) * .1, 1.2, tip], f.seed + 30 + i, .8)
    }
    // Rain stains on the pier fronts under each slab, heavier where a pipe overflows.
    for (const x of [lot.pier / 2, lot.w - lot.pier / 2]) if (!f.out) mark(b, p, x < 1 ? stain.streaks : stain.rust, [x, -1.0 + lot.storey, -.004], lot.pier - .02, 1.6, Math.PI)
  })
}

// The rusted frame of a sign that has gone: angle iron standing out from the east pier above the shop, braced back
// to the wall, with one sheet of the old sign still hanging in it.
function signFrame(b: Bag, p: Paints) {
  const x = lot.w - .16, y0 = 3.75, y1 = 5.7, out = -1.16
  for (const y of [y0, y1, (y0 + y1) / 2 + .2]) b.box(p.metal, x, y, out / 2, .04, .04, -out, RUST)
  for (const z of [out + .02, out / 2, -.02]) b.box(p.metal, x, (y0 + y1) / 2, z, .039, y1 - y0, .039, RUST)
  b.rod(p.metal, [x, y1, out + .03], [x - .9, y1 + .5, -.02], .007, RUST, 5); b.rod(p.metal, [x, y0, out + .03], [x - .9, y0 - .2, -.02], .007, RUST, 5)
  b.rod(p.metal, [x, y1, out + .03], [x, y1 + .75, -.02], .007, RUST, 5)
  for (const s of [-1, 1]) b.panel(p.signs, sign.relic, AT, .52, .7, { at: [x + s * .022, y1 - .42, out / 2 - .26], turn: [0, s * Math.PI / 2, s * .03] })
  b.box(p.metal, x, y1 - .42, out / 2 - .26, .004, .7, .52, RUST, [.03, 0, 0])
  mark(b, p, stain.rust, [lot.w - lot.pier / 2, y0 - .7, -.004], lot.pier - .02, 1.6, Math.PI)
}

export function verandahs(b: Bag, p: Paints) {
  // The two piers, and at the top a parapet return over each.
  for (const x of [lot.pier / 2, lot.w - lot.pier / 2]) {
    b.box(p.render, x, (topOf + .95) / 2, lot.pier / 2, lot.pier, topOf + .95, lot.pier, WALL)
    mark(b, p, stain.foot, [x, .4, -.005], lot.pier, .8, Math.PI)
    for (let y = 9; y < topOf; y += 5.44) mark(b, p, stain.streaks, [x, y, -.004], lot.pier - .02, 2.2, Math.PI, '#dddddd')
  }
  // The pier's east face is part of the side street's wall.
  mark(b, p, stain.foot, [lot.w + .004, .4, lot.pier / 2], lot.pier, .8, Math.PI / 2)
  // The beam over the shop, which the board hangs on.
  b.box(p.render, lot.w / 2, 2.96, .14, lot.w - 2 * lot.pier + .01, .48, .26, WALL)
  for (const f of floors) floor(b, p, f)
  signFrame(b, p)
}
