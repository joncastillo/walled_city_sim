import * as T from 'three'
import { Bins, rectUV, seeded, type Rect, type V3 } from './lot-5-kit'
import { HARD, RENDER_TILE, STAIN, type Surfaces } from './lot-5-surfaces'
import { cable, foldingGate, shade, stain } from './lot-5-parts'
import { GOODS, goods, labelAt, tagAt } from './lot-6-goods'

// Lot 6 at street level: a rice and oil shop open to the pavement. Rice stands in open sacks and tubs with price
// tickets, full sacks are stacked on a pallet, oil is in square tins, and a steelyard hangs at the door.
// The trade is the brief's; the layout, name and prices are invented. Goods keep within z -1.0.
export const GROUND = 3.2
const OPEN = { x0: .18, x1: 2.92, head: 2.5, deep: 3.1 }

export function riceShop(b: Bins, s: Surfaces, wide: number, wall: string) {
  const g = goods(), { x0, x1, head, deep } = OPEN, inside = shade('#c9c8b4', .55)
  // Piers, beam, party walls, back wall, ceiling and the terrazzo floor a finger above the pavement.
  b.slab(s.render, 0, x0, 0, GROUND, 0, .32, RENDER_TILE, wall)
  b.slab(s.render, x1, wide, 0, GROUND, 0, .32, RENDER_TILE, wall)
  b.slab(s.render, x0, x1, head, GROUND, 0, .32, RENDER_TILE, wall)
  for (const x of [.004, wide - .034]) b.slab(s.render, x, x + .03, 0, GROUND, .32, 4.5, RENDER_TILE, shade(wall, .8))
  b.slab(s.render, x0 - .14, x0, 0, 3, .32, deep, RENDER_TILE, inside)
  b.slab(s.render, x1, x1 + .14, 0, 3, .32, deep, RENDER_TILE, inside)
  b.slab(s.render, x0, x1, 0, 3, deep, deep + .05, RENDER_TILE, inside)
  b.slab(s.render, x0, x1, 2.96, 3.02, .3, deep, RENDER_TILE, shade(inside, .7))
  // Laid in squares so the chips keep their true size; each square is a shade apart, as poured bays are.
  for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) {
    const fx = x0 + (x1 - x0) * i / 5, fz = -.02 + (deep + .02) * k / 6
    b.slab(s.hard, fx, fx + (x1 - x0) / 5, -.03, .025 - ((i + k) % 2) * .0015, fz, fz + (deep + .02) / 6, HARD.terrazzo, shade('#a9a698', .92 + ((i * 3 + k * 5) % 4) * .04))
  }
  // Green gloss dado inside, as shops had, and shade gathering toward the back and under the ceiling.
  for (const [x, turn] of [[x0 + .003, -1], [x1 - .003, 1]] as const) {
    for (let k = 0; k < 5; k++) b.card(s.hard, HARD.paint, [x, .6, .6 + k * .555], .555, 1.2, shade('#4f6f5c', 1 - k * .06), [0, turn * Math.PI / 2, 0])
    b.card(s.stain, STAIN.shade, [x + (turn < 0 ? .002 : -.002), 2.4, 1.7], 2.8, 1.2, '#ffffff', [0, turn * Math.PI / 2, 0])
    b.card(s.stain, STAIN.foot, [x + (turn < 0 ? .002 : -.002), .25, 1.7], 2.8, .5, '#ffffff', [0, turn * Math.PI / 2, 0])
  }
  for (let k = 0; k < 5; k++) b.card(s.hard, HARD.paint, [x0 + (x1 - x0) * (k + .5) / 5, .6, deep - .003], (x1 - x0) / 5, 1.2, '#44604f')
  b.card(s.stain, STAIN.shade, [(x0 + x1) / 2, 2.2, deep - .006], x1 - x0, 1.6)
  for (const [a, c] of [[0, x0], [x1, wide]]) stain(b, s, STAIN.foot, (a + c) / 2, .8, c - a, .8)
  // The board over the door, the painted pier, and both halves of the folding gate pushed back.
  b.plate(g, GOODS.board, [(x0 + x1) / 2, 2.84, -.05], [2.36, .56, .04], '#ffffff', [.05, 0, 0])
  b.slab(s.hard, x0 + .2, x1 - .2, 2.53, 2.56, -.08, 0, HARD.wood, '#3a2a1c')
  b.plate(g, GOODS.pillar, [x1 + .09, 1.55, -.006], [.15, .9, .01])
  foldingGate(b, s, x0, x1, .025, head - .04, .12, 7, '#77786c', -1)
  foldingGate(b, s, x0, x0 + .5, .025, head - .04, .2, 7, '#77786c', 1)
  stock(b, s, g)
  fittings(b, s, g)
}

// A full sack lying flat: a stuffed pillow with its print uppermost and bare cloth round the sides. It is fat in
// the middle, its sides belly out, its sewn ends are pinched thin and droop a little over whatever it lies on.
function sack(b: Bins, mat: T.Material, print: Rect, side: Rect, at: V3, yaw: number, seed: number, size: V3 = [.5, .17, .82]) {
  const r = seeded(seed * 61 + 5), [w, h, d] = size, geo = new T.BoxGeometry(w, h, d, 8, 2, 8), p = geo.attributes.position, lump = r() * 6
  for (let i = 0; i < p.count; i++) {
    const nx = p.getX(i) / (w / 2), nz = p.getZ(i) / (d / 2), ny = p.getY(i) / (h / 2)
    const full = (1 - nx ** 4 * .62) * (1 - nz ** 6 * .8), belly = 1 - ny * ny
    // The stuffing rounds the middle and pinches the sewn ends; the grain settles in soft lumps.
    p.setY(i, p.getY(i) * (.34 + .66 * full) - nz ** 4 * .022 + (ny > 0 ? Math.sin(nx * 3.1 + lump) * Math.sin(nz * 4.3 + lump * 2) * .008 * full : 0))
    p.setX(i, p.getX(i) * (1 - Math.abs(nz) ** 3 * .12) + Math.sign(nx) * belly * .028 * (Math.abs(nx) > .99 ? 1 : 0) * (1 - nz ** 4))
    p.setZ(i, p.getZ(i) + Math.sign(nz) * belly * .012 * (Math.abs(nz) > .99 ? 1 : 0))
  }
  geo.computeVertexNormals()
  const n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const flat = Math.abs(n.getY(i)) > .6, rect = flat && n.getY(i) > 0 ? print : side
    const [u, v] = flat ? rectUV(rect, .5 - p.getX(i) / w, p.getZ(i) / d + .5) : rectUV(rect, (p.getX(i) + p.getZ(i)) / (w + d) + .5, p.getY(i) / h + .5)
    uv.setXY(i, u, v)
  }
  // The box's six faces do not share corners, which leaves a hard rim. Points at the same place take one normal.
  const sums = new Map<string, T.Vector3>(), key = (i: number) => p.getX(i).toFixed(4) + ',' + p.getY(i).toFixed(4) + ',' + p.getZ(i).toFixed(4)
  for (let i = 0; i < p.count; i++) { const k = key(i), sum = sums.get(k) ?? new T.Vector3(); sums.set(k, sum.add(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i)))) }
  for (let i = 0; i < p.count; i++) { const v = sums.get(key(i))!.clone().normalize(); n.setXYZ(i, v.x, v.y, v.z) }
  b.shape(mat, geo, null, ['#ffffff', '#efe8d8', '#e2dccb'][Math.floor(r() * 3)], at, [(r() - .5) * .06, yaw + (r() - .5) * .14, (r() - .5) * .05])
}

// An open sack standing with its mouth rolled down, heaped with rice, and a price ticket on a bamboo slip.
function openSack(b: Bins, mat: T.Material, hardMat: T.Material, cloth: Rect, fill: Rect, at: V3, radius: number, high: number, tag: number, tint = '#ffffff') {
  b.lathe(mat, [[0, 0], [radius * .86, 0], [radius * 1.04, high * .25], [radius * 1.06, high * .6], [radius, high * .9], [radius * 1.07, high * .96], [radius * 1.06, high], [radius * .93, high * 1.01], [radius * .9, high * .93]], cloth, tint, at, 14)
  b.lathe(mat, [[radius * .92, high * .93], [radius * .7, high * 1.03], [radius * .36, high * 1.1], [0, high * 1.13]], fill, '#ffffff', at, 14)
  if (tag < 0) return
  const x = at[0] + radius * .2, y = at[1] + high * 1.08, z = at[2] - radius * .3
  b.box(hardMat, [x, y + .1, z], [.008, .26, .003], HARD.bamboo, '#ffffff', [.25, 0, 0])
  b.plate(mat, tagAt(tag), [x, y + .21, z - .035], [.085, .125, .003], '#ffffff', [.25, 0, (tag - 1.5) * .05])
}

// A square 18 litre oil tin: printed face to the street, bare tinplate round it, a pressed top with cap and handle.
function oilTin(b: Bins, mat: T.Material, s: Surfaces, face: Rect, at: V3, yaw: number) {
  const [x, y, z] = at, w = .235, h = .35
  b.box(mat, [x, y + h / 2, z], [w, h, w], GOODS.tinplate, '#ffffff', [0, yaw, 0])
  b.card(mat, face, [x - Math.sin(yaw) * (w / 2 + .002), y + h / 2, z - Math.cos(yaw) * (w / 2 + .002)], w - .012, h - .02, '#ffffff', [0, yaw, 0])
  b.rod(s.hard, [x + .06, y + h, z + .06], [x + .06, y + h + .02, z + .06], .022, HARD.brass, '#c9a84a', 8, true)
  b.tube(s.hard, [[x - .06, y + h, z], [x - .05, y + h + .03, z], [x + .02, y + h + .03, z], [x + .03, y + h, z]], .004, HARD.steel, '#8d8a7c', 4)
}

// What the shop sells, front to back.
function stock(b: Bins, s: Surfaces, g: T.Material) {
  const { x0, x1, deep } = OPEN, r = seeded(66)
  // On the pavement at the west of the door: a low board with three open sacks of rice, two tubs of beans behind.
  b.slab(s.hard, x0 + .04, x0 + 1.34, .0, .07, -.78, -.2, HARD.wood, '#7a6448')
  const kinds: [Rect, string][] = [[GOODS.jute, '#ffffff'], [GOODS.woven, '#ffffff'], [GOODS.jute, '#e8dcc0']]
  kinds.forEach(([cloth, tint], i) => openSack(b, g, s.hard, cloth, GOODS.rice, [x0 + .27 + i * .43, .07, -.5], .2, .52 + (i % 2) * .06, i, tint))
  for (let i = 0; i < 2; i++) {
    const at: V3 = [x0 + .36 + i * .5, .025, .08]
    b.lathe(s.hard, [[0, 0], [.2, 0], [.23, .4], [.24, .42], [.21, .42], [.2, .36]], HARD.wood, '#6a543a', at, 14)
    for (const y of [.08, .32]) b.lathe(s.hard, [[.236, y], [.24, y + .03]], HARD.rust, '#ffffff', at, 14)
    b.lathe(g, [[.21, .36], [.12, .42], [0, .45]], [GOODS.beans[0] + i * 128, GOODS.beans[1], 128, 128], '#ffffff', at, 12)
  }
  // Along the west wall inside: a long wooden bin in three parts with sloping fronts, each heaped, a scoop in one.
  const bin = { x0: x0, x1: x0 + .62, z0: .75, z1: 2.55, high: .82 }
  b.slab(s.hard, bin.x0, bin.x1, 0, bin.high, bin.z1 - .02, bin.z1, HARD.wood, '#7a6448')
  b.slab(s.hard, bin.x0, bin.x1, 0, bin.high, bin.z0, bin.z0 + .02, HARD.wood, '#7a6448')
  b.slab(s.hard, bin.x1 - .022, bin.x1, 0, bin.high - .22, bin.z0, bin.z1, HARD.wood, '#86704e')
  for (let i = 0; i < 3; i++) {
    const z0 = bin.z0 + i * .6, zm = z0 + .3
    if (i) b.slab(s.hard, bin.x0, bin.x1, 0, bin.high, z0 - .01, z0 + .01, HARD.wood, '#6f5a40')
    // The heap: a low mound of rice cards would be flat, so it is a squashed dome.
    const heap = new T.SphereGeometry(.34, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(.88, .42 + i * .08, .84)
    const uv = heap.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, ...rectUV(GOODS.rice, uv.getX(k), uv.getY(k)))
    b.shape(g, heap, null, ['#ffffff', '#f2ead6', '#e9e4d6'][i], [bin.x0 + .31, bin.high - .3, zm])
    b.plate(g, tagAt(i + 1), [bin.x1 - .1, bin.high + .02, zm - .1], [.085, .125, .003], '#ffffff', [0, Math.PI / 2 - .3, 0])
    b.box(s.hard, [bin.x1 - .1, bin.high - .1, zm - .1], [.008, .2, .003], HARD.bamboo, '#ffffff', [0, Math.PI / 2 - .3, 0])
  }
  // A tin scoop left in the rice.
  b.lathe(s.hard, [[0, 0], [.05, .005], [.055, .13], [.05, .13]], HARD.alloy, '#c9c9c0', [bin.x0 + .4, bin.high - .12, bin.z0 + .42], 10, [1.1, .5, 0])
  b.rod(s.hard, [bin.x0 + .4, bin.high - .1, bin.z0 + .4], [bin.x0 + .47, bin.high - .03, bin.z0 + .32], .012, HARD.wood, '#6a543a', 6, true)
  // East side by the door: full sacks stacked five high on a pallet, the top ones askew.
  const px = x1 - .42
  b.slab(s.hard, px - .34, px + .34, 0, .09, .22, 1.16, HARD.wood, '#86704e')
  for (let layer = 0; layer < 6; layer++) {
    const jute = layer % 3 !== 1
    sack(b, g, jute ? GOODS.sackA : GOODS.sackB, jute ? GOODS.jute : GOODS.woven, [px + (r() - .5) * .05, .18 + layer * .155, .68 + (r() - .5) * .06], (layer % 2) * Math.PI + (layer === 5 ? .35 : 0), layer, [.56, .18, .86])
  }
  // One more dropped on the floor beside the stack.
  sack(b, g, GOODS.sackB, GOODS.woven, [px - .66, .125, .72], .08, 9, [.5, .2, .8])
  // Oil: two courses of square tins on the pavement at the east of the door, one more opened for the measure.
  for (let i = 0; i < 5; i++) {
    const course = i < 3 ? 0 : 1, col = course ? i - 3 + .5 : i
    oilTin(b, g, s, (i + course) % 2 ? GOODS.tinB : GOODS.tinA, [x1 - .16 - col * .25, .0 + course * .352, -.42 + (r() - .5) * .03], (r() - .5) * .12)
  }
  oilTin(b, g, s, GOODS.tinA, [x1 - .95, .0, -.3], .5)
  // Shelves on the east wall, deeper in: bottles of soy, wine and oil, and small tins.
  const sx = x1 - .012
  for (let level = 0; level < 4; level++) {
    const y = .95 + level * .42
    b.slab(s.hard, sx - .24, sx, y - .025, y, 1.45, deep - .1, HARD.wood, '#7a6448')
    for (let i = 0; i < 9; i++) {
      const z = 1.55 + i * .16 + (r() - .5) * .02, kind = Math.floor(r() * 4), x = sx - .12 + (r() - .5) * .03
      if (level === 3 && i % 3 === 0) continue
      if ((level + i) % 4 === 0) {
        b.box(g, [x, y + .09, z], [.11, .18, .11], GOODS.tinplate, ['#ffffff', '#c9d8c0', '#e0b0a0'][kind % 3], [0, r() * .4, 0])
        continue
      }
      const glass = ['#6a4a2c', '#7c9068', '#9a6a30', '#4c6a4c'][kind]
      b.lathe(s.hard, [[0, 0], [.036, 0], [.038, .15], [.03, .19], [.014, .22], [.014, .27], [.017, .275], [.017, .29], [0, .29]], HARD.steel, glass, [x, y, z], 9)
      b.card(g, labelAt(kind), [x - .039, y + .085, z], .06, .09, '#ffffff', [0, Math.PI / 2, 0])
    }
  }
}

// The shop's fittings: counter with abacus and scale, the steelyard at the door, lamps, calendar, price board, shrine.
function fittings(b: Bins, s: Surfaces, g: T.Material) {
  const { x0, x1, deep, head } = OPEN, mid = (x0 + x1) / 2
  // Counter across the back, its top worn pale, and what sits on it.
  b.slab(s.hard, mid - .45, mid + .75, 0, .86, deep - .75, deep - .3, HARD.wood, '#5f4c36')
  b.slab(s.hard, mid - .48, mid + .78, .86, .9, deep - .78, deep - .27, HARD.wood, '#9a8463')
  b.card(g, GOODS.abacus, [mid + .4, .904, deep - .55], .34, .17, '#ffffff', [Math.PI / 2, .2, 0])
  // The abacus beads are a picture; its frame and the beam across it are real wood standing proud of them.
  for (const [dx, dz, w, d] of [[0, -.09, .35, .012], [0, .09, .35, .012], [-.175, 0, .012, .19], [.175, 0, .012, .19], [0, -.04, .34, .008]] as const) {
    const c = Math.cos(.2), n = Math.sin(.2)
    b.box(s.hard, [mid + .4 + dx * c + dz * n, .912, deep - .55 - dx * n + dz * c], [w, .022, d], HARD.wood, '#3a2618', [0, .2, 0])
  }
  // On the counter: a pile of brown paper bags under a stone, the day book open with a pencil across it, and the
  // cash tin. Over it a ball of red and white twine hangs in a wire cage, its end let down to hand.
  for (let i = 0; i < 6; i++) b.box(g, [mid + .08 + (i % 2) * .006, .904 + i * .004, deep - .42], [.2, .0035, .28], GOODS.jute, i % 2 ? '#c9a878' : '#b8986a', [0, .1 + (i % 3) * .03, 0])
  b.shape(s.hard, new T.SphereGeometry(.04, 8, 6).scale(1.2, .6, 1), HARD.concrete, '#8d8a80', [mid + .09, .95, deep - .4])
  for (const side of [-1, 1]) b.box(s.hard, [mid + .52 + side * .075, .906, deep - .2], [.15, .012, .21], HARD.paint, '#e2dcc6', [0, .2, side * .04])
  b.box(s.hard, [mid + .52, .903, deep - .2], [.31, .006, .22], HARD.paint, '#3a4a6a', [0, .2, 0])
  b.rod(s.hard, [mid + .46, .917, deep - .24], [mid + .6, .917, deep - .18], .0035, HARD.paint, '#c9a23a', 5, true)
  b.box(s.hard, [mid - .36, .94, deep - .42], [.2, .08, .14], HARD.paint, '#7a2a22', [0, -.15, 0])
  b.box(s.hard, [mid - .36, .984, deep - .42], [.06, .008, .012], HARD.brass, '#ffffff', [0, -.15, 0])
  const tx = mid + .1, tz = deep - .62
  b.shape(s.hard, new T.SphereGeometry(.055, 10, 8), HARD.paint, '#c2584a', [tx, 2.22, tz])
  for (let i = 0; i < 4; i++) b.shape(s.hard, new T.TorusGeometry(.056, .003, 3, 10).rotateY(i * .8).rotateX(.4 + i * .5), HARD.paint, '#e8e2d0', [tx, 2.22, tz])
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.rod(s.hard, [tx + Math.cos(a) * .062, 2.16, tz + Math.sin(a) * .062], [tx, 2.32, tz], .0015, HARD.steel, '#55534c', 3) }
  b.rod(s.hard, [tx, 2.32, tz], [tx, 2.96, tz], .0015, HARD.steel, '#55534c', 3)
  cable(b, s, [tx, 2.165, tz], [tx + .02, 1.5, tz - .03], 0, 9, .0015, '#d8a8a0')
  // A platform scale with its dial head.
  b.box(s.hard, [mid - .12, .94, deep - .52], [.3, .08, .34], HARD.paint, '#3d6a5a')
  b.box(s.hard, [mid - .12, .99, deep - .54], [.27, .012, .27], HARD.alloy)
  b.box(s.hard, [mid - .12, 1.2, deep - .38], [.05, .46, .04], HARD.paint, '#3d6a5a')
  b.lathe(s.hard, [[0, 0], [.11, 0], [.11, .05], [0, .05]], HARD.paint, '#3d6a5a', [mid - .12, 1.47, deep - .37], 16, [-Math.PI / 2, 0, 0])
  b.card(g, GOODS.dial, [mid - .12, 1.47, deep - .423], .2, .2)
  b.plate(g, GOODS.calendar, [mid + .55, 1.85, deep - .01], [.3, .41, .012])
  b.plate(g, GOODS.prices, [mid - .45, 1.75, deep - .012], [.5, .68, .02])
  // The earth god at the foot of the west wall by the door, with an incense tin and two oranges.
  b.box(s.hard, [x0 + .15, .15, .52], [.28, .26, .16], HARD.wood, '#8f2a22')
  b.card(g, GOODS.shrine, [x0 + .15, .16, .438], .22, .22)
  b.lathe(s.hard, [[0, 0], [.035, 0], [.04, .06], [0, .06]], HARD.brass, '#a8843c', [x0 + .15, .025, .36], 9)
  for (const dx of [-.008, .006, .016]) b.rod(s.hard, [x0 + .15 + dx, .08, .36], [x0 + .15 + dx * 2.2, .22, .36 - Math.abs(dx)], .0018, HARD.wood, '#9a3a2c', 3)
  for (const dx of [-.08, .09]) b.shape(s.hard, new T.SphereGeometry(.034, 8, 6), HARD.brass, '#e08a2c', [x0 + .15 + dx, .058, .37])
  // Steelyard hung on a hook in the beam at the east of the door: wooden beam with brass marks, the pan on three
  // chains at the short end, the weight on its loop. This is the hanging balance of the brief.
  const hx = x1 - .42, hz = -.14, top = head
  b.tube(s.hard, [[hx, top, hz], [hx + .012, top - .05, hz], [hx, top - .09, hz], [hx - .008, top - .05, hz]], .004, HARD.steel, '#55534c', 4)
  cable(b, s, [hx, top - .09, hz], [hx, top - .62, hz], 0, 4, .003, '#6a5a40')
  const by = top - .63
  b.rod(s.hard, [hx - .16, by, hz], [hx + .52, by + .025, hz], .009, HARD.wood, '#5a3c22', 7, true, .006)
  for (let i = 0; i < 16; i++) b.box(s.hard, [hx + .04 + i * .028, by + .004 + i * .001, hz - .0085], [.003, .012, .002], HARD.brass)
  b.rod(s.hard, [hx - .16, by, hz], [hx - .18, by, hz], .012, HARD.brass, '#ffffff', 7, true)
  const pan = by - .52
  b.lathe(s.hard, [[0, 0], [.1, .004], [.15, .028], [.165, .05], [.158, .05], [.144, .032], [.098, .012], [0, .008]], HARD.brass, '#c9a85a', [hx - .13, pan, hz], 18)
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .4
    b.rod(s.hard, [hx - .13, by - .03, hz], [hx - .13 + Math.cos(a) * .158, pan + .05, hz + Math.sin(a) * .158], .0018, HARD.steel, '#8d8a7c', 3)
  }
  b.rod(s.hard, [hx - .13, by, hz], [hx - .13, by - .03, hz], .003, HARD.steel)
  cable(b, s, [hx + .3, by + .012, hz], [hx + .3, by - .16, hz], 0, 5, .002, '#6a5a40')
  b.lathe(s.hard, [[0, 0], [.03, .004], [.036, .045], [.02, .07], [.008, .08], [0, .08]], HARD.steel, '#4a443a', [hx + .3, by - .24, hz], 10)
  // Two battens of fluorescent tube on the ceiling and a bare bulb at the door.
  for (const z of [.9, 2.2]) {
    b.box(s.hard, [mid, 2.94, z], [1.3, .04, .07], HARD.paint, '#cfcbbd')
    b.rod(s.lamp, [mid - .6, 2.905, z], [mid + .6, 2.905, z], .016, HARD.paint, '#eef2e2', 8, true)
  }
  cable(b, s, [mid - .7, head, .05], [mid - .7, head - .32, .05], 0, 6, .003)
  b.shape(s.lamp, new T.SphereGeometry(.03, 10, 8), null, '#fff0c0', [mid - .7, head - .36, .05])
  b.rod(s.hard, [mid - .7, head - .33, .05], [mid - .7, head - .3, .05], .014, HARD.brass, '#ffffff', 7, true)
  // A stool for the keeper and a stack of folded empty sacks beside the counter.
  b.lathe(s.hard, [[0, .42], [.15, .42], [.155, .4], [.03, .38], [.025, .03], [.13, .01], [.13, 0]], HARD.wood, '#5a4630', [mid + 1.0, .025, deep - 1.0], 12)
  for (let i = 0; i < 5; i++) b.box(g, [mid - .85, .045 + i * .03, deep - .6], [.5, .028, .6], GOODS.jute, i % 2 ? '#e8dcc0' : '#ffffff', [0, (i % 3 - 1) * .08, 0])
}
