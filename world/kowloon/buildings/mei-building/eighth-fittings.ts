// Small fixed fittings of 8/F: stair, drain stack, partition and windows. Added after the building is lit, so none of the
// baked meshes move. Placed against the built walls; make and wear are inferred. Each block is keyed by review name.
import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../../engine/objects'
import { eighthFloors } from './eighth-floors'
import { floorPlan, windowsOn } from './layout'
import { floorY, inner } from './plan'

export function eighthFittings(root: T.Object3D, wanted: Set<string>) {
  const g = new T.Group(), y = floorY(8), r = random(881)
  const iron = paint('#4a4640'), rust = paint('#6a4026'), brass = paint('#9c7f3e'), wood = paint('#4e3420')
  if (wanted.has('floor')) {
    const laid = new T.Group()
    eighthFloors(laid)
    g.add(laid)
  }
  if (wanted.has('stair-treads')) {
    // A worn steel nosing on each tread of both flights, screwed at the ends. Treads rise .17 every .26 m.
    const steel = paint('#77766e'), bright = paint('#a3a196')
    const nose = (x: number, top: number, z0: number, z1: number, out: number) => {
      box(g, [x + out * .012, top + .004, (z0 + z1) / 2], [.028, .008, z1 - z0], steel)
      box(g, [x + out * .004, top + .009, (z0 + z1) / 2 + (r() - .5) * .08], [.012, .002, (z1 - z0) * (.4 + r() * .3)], bright)
      for (const z of [z0 + .03, z1 - .03]) rod(g, [x + out * .016, top + .008, z], [x + out * .016, top + .011, z], .006, iron, 6)
    }
    for (let k = 1; k <= 8; k++) nose(-2.72 - .26 * (k - 1), y + .17 * k, -3.66, -3.27, -1)
    for (let k = 1; k <= 6; k++) nose(-4.32 + .26 * (k - 1), y - 1.02 + .17 * k, -3.0, -2.45, 1)
  }
  if (wanted.has('stair-rail')) {
    // Flat balusters under the handrail on their foot plates, a collar at each and a cap at the low end.
    const height = (x: number) => y + .94 + (-2.8 - x) * .653
    for (let k = 0; k < 6; k++) {
      const x = -2.85 - k * .26, foot = y + .17 * (k + 1)
      rod(g, [x, foot, -3.235], [x, height(x) - .02, -3.235], .009, rust, 6)
      box(g, [x, foot + .006, -3.235], [.06, .01, .05], iron)
      rod(g, [x, height(x) - .045, -3.235], [x, height(x) - .012, -3.235], .017, iron, 8)
    }
    rod(g, [-2.72, height(-2.72) - .03, -3.235], [-2.72, height(-2.72) + .035, -3.235], .038, brass, 14)
  }
  if (wanted.has('toilet-drainpipe')) {
    // Strap clamps back to the wall, a collar at each joint and rust below them.
    for (const h of [.55, 1.62, 2.4]) {
      rod(g, [-5, y + h - .025, 3.24], [-5, y + h + .025, 3.24], .072, iron, 16)
      box(g, [-5, y + h, 3.14], [.2, .035, .012], iron)
      box(g, [-5, y + h, 3.19], [.02, .03, .1], iron)
      for (const s of [-1, 1]) rod(g, [-5 + s * .075, y + h, 3.14], [-5 + s * .075, y + h, 3.158], .008, rust, 6)
    }
  }
  if (wanted.has('walls')) {
    // Surface wiring along the partition with a switch and a socket, and scuffed grime at its foot.
    const z = -.43
    rod(g, [-5.45, y + 2.3, z + .012], [-4.45, y + 2.3, z + .012], .01, paint('#b9b6a8'), 6)
    rod(g, [-4.55, y + 2.3, z + .012], [-4.55, y + 1.36, z + .012], .01, paint('#b9b6a8'), 6)
    for (const [h, w] of [[1.32, .08], [.36, .11]]) {
      box(g, [-4.55, y + h, z + .018], [w, .09, .034], paint('#3a2c20'))
      for (const s of [-1, 1]) rod(g, [-4.55 + s * .018, y + h, z + .03], [-4.55 + s * .018, y + h, z + .044], .008, paint('#d8d3c4'), 8)
    }
    rod(g, [-4.55, y + 1.28, z + .012], [-4.55, y + .4, z + .012], .008, paint('#b9b6a8'), 6)
  }
  if (wanted.has('windows')) {
    // A concrete sill with a timber head and jambs round each window, and a short curtain drawn to one side.
    const rooms = floorPlan(8), cloths = ['#54707c', '#8c4a3c', '#7d8a58', '#b89c70']
    let n = 0
    for (const side of ['north', 'south', 'east'] as const) for (const h of windowsOn(side, rooms)) {
      const wide = h.to - h.from, mid = (h.from + h.to) / 2
      const put = (along: number, up: number, inward: number, w: number, high: number, deep: number, finish: T.Material) => {
        if (side === 'east') box(g, [inner.east - inward, up, along], [deep, high, w], finish)
        else box(g, [along, up, side === 'north' ? inner.north + inward : inner.south - inward], [w, high, deep], finish)
      }
      put(mid, y + h.sill - .022, .045, wide + .14, .05, .1, paint('#8d887c'))
      put(mid, y + h.head + .025, .018, wide + .096, .05, .034, wood)
      for (const e of [h.from - .025, h.to + .025]) put(e, y + (h.sill + h.head) / 2, .018, .046, h.head - h.sill, .034, wood)
      put(mid, y + h.head - .045, .04, wide + .06, .008, .008, iron)
      const cloth = paint(cloths[n++ % cloths.length]), drop = (h.head - h.sill) * .9
      for (let k = 0; k < 6; k++) put(h.from + .025 + k * wide * .06, y + h.head - .05 - drop / 2, .035 + (k % 2) * .022, wide * .065, drop - (k % 3) * .012, .008, cloth)
    }
  }
  root.add(g)
}
