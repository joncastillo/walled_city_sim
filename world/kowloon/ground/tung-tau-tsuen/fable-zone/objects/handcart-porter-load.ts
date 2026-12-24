import * as T from 'three'
import { carton } from '../../../../../../components/props/carton'
import { seeded, type Parts, type V3 } from './canvas-lorry-kit'
import { skins } from './canvas-lorry-skins'
import { cart, hooks } from './handcart-porter-cart'
import { cord } from './kerb-bikes-parts'
import { bikeSkins, cell } from './kerb-bikes-skins'

// The load on the handcart: four cartons in two rows on the deck, two 50 kg rice sacks laid along them, and hemp
// rope over the lot: one turn across at each end hooked under the deck, and one fore and aft from the stop rail
// to the push bar's brace. What a porter carried here on a given day is not recorded: the load is invented, and
// the sacks carry the same invented miller's mark as those on the lorry.
const ROWS = { back: { z: .345, long: .44, high: .3 }, front: { z: .835, long: .43, high: .26 } }
const WIDE = .268, SACK = { long: .78, wide: .45, thick: .2 }
// The top of the cartons at a place along the cart.
const cartonTop = (z: number) => cart.deck + (z < .59 ? ROWS.back.high : ROWS.front.high) + .012
// The middle of the lower sack at a place along the cart: it lies on rows of unequal height, nose down.
const PITCH = .085, lowerY = (z: number) => cart.deck + .28 + .012 + SACK.thick * .47 - (z - cart.axle) * PITCH

// A filled sack lying along x: a pillow with soft corners, pinched at its sewn ends, which hang a little where
// nothing holds them up. Its picture has one face in each half.
function sackShape(droop: number) {
  const g = new T.SphereGeometry(1, 20, 12), p = g.attributes.position, uv = g.attributes.uv
  const soft = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e
  for (let i = 0; i < p.count; i++) {
    const x = soft(p.getX(i), .45), y = soft(p.getY(i), .75), z = soft(p.getZ(i), .5)
    const pinch = 1 - .55 * Math.abs(x) ** 6, lump = 1 + .06 * Math.sin(x * 6 + z * 5) * Math.cos(z * 5)
    p.setXYZ(i, x * SACK.long / 2, y * SACK.thick / 2 * pinch * lump - droop * x * x * Math.abs(x), z * SACK.wide / 2 * (1 - .12 * Math.abs(x) ** 8))
    // Each face is laid so that its mark reads the right way round from outside.
    uv.setXY(i, (x * .5 + .5) * .5 + (y >= 0 ? 0 : .5), y >= 0 ? .5 - z * .5 : z * .5 + .5)
  }
  g.computeVertexNormals()
  return g
}

export function load(g: T.Group, k: Parts) {
  const r = seeded(23), jute = skins().sack, P = bikeSkins().pictures, rope = cell('rope')
  // Cartons: the back pair taller than the front pair, none quite square to its neighbour.
  let seed = 4
  for (const row of [ROWS.back, ROWS.front]) for (const side of [-1, 1]) {
    while (seed % 3 === 0) seed++
    const box = carton(WIDE, row.high, row.long, seed++, { tone: (seed + (side > 0 ? 1 : 0)) % 2, mark: seed % 3, dirt: 1 })
    box.position.set(side * (WIDE / 2 + .003) + (r() - .5) * .008, cart.deck + .001, row.z + (r() - .5) * .012)
    box.rotation.y = (r() - .5) * .05
    g.add(box)
  }
  // Two sacks, the upper one skewed across the lower.
  k.put(jute, sackShape(.012), [-.012, lowerY(cart.axle + .01), cart.axle + .01], [PITCH, Math.PI / 2 + .03, 0])
  k.put(jute, sackShape(.03), [.02, lowerY(cart.axle - .02) + SACK.thick * .86, cart.axle - .02], [PITCH * .6, Math.PI / 2 - .16, .03])
  // Ropes across, pulled down hard enough to bite into the sacks.
  const top = (z: number) => lowerY(z) + SACK.thick * .86
  for (const z of [hooks[0] + .02, hooks[2] - .03]) {
    const yc = cartonTop(z), y1 = lowerY(z), y2 = top(z), half: V3[] = [
      [cart.half + .02, cart.deck - .03, z - .02], [cart.half + .006, cart.deck + .02, z - .008], [WIDE + .011, yc - .1, z], [WIDE + .009, yc - .004, z],
      [.236, yc + .03, z], [.222, y1, z], [.205, y1 + .07, z], [.2, y2 - .04, z], [.188, y2 + .035, z], [.12, y2 + .082, z], [0, y2 + .09, z + .004],
    ]
    cord(k, P, rope, [...half, ...half.slice(0, -1).reverse().map(([x, y, zz]): V3 => [-x, y, zz])], .0055, 6, .5, .03)
    // The tail of each rope is hitched round the standing part above its hook.
    for (const side of [-1, 1]) {
      const knot: V3[] = []
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 4; knot.push([side * (cart.half + .007 + Math.cos(a) * .008), cart.deck + .03 + i * .0025, z - .006 + Math.sin(a) * .008]) }
      cord(k, P, rope, knot, .0045, 5, .5, .03)
      cord(k, P, rope, [[side * (cart.half + .012), cart.deck + .065, z - .004], [side * (cart.half + .03), cart.deck + .01, z + .02], [side * (cart.half + .024), cart.deck - .09, z + .03]], .0045, 5, .5, .03)
    }
  }
  // The rope fore and aft: from the stop rail up over both sacks and down to the brace of the push bar.
  const zf = cart.front, zb = cart.back
  cord(k, P, rope, [
    [.03, cart.deck + .13, zf - .008], [.03, cart.deck + .16, zf - .03], [.028, cartonTop(1) + .01, zf - .05], [.024, lowerY(.97) + .02, .985], [.022, top(.92) + .05, .93],
    [.02, top(.8) + .096, .8], [.02, top(.6) + .1, .6], [.02, top(.4) + .1, .38], [.02, top(.26) + .055, .245], [.022, lowerY(.21) + .0, .2], [.024, cartonTop(.2) + .02, .16],
    [.03, cart.deck + .43, zb - .035], [.03, cart.deck + .372, zb - .062],
  ], .0055, 6, .5, .03)
  for (const [y, z] of [[cart.deck + .13, zf - .005], [cart.deck + .36, zb - .06]]) {
    const wrap: V3[] = []
    for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 5; wrap.push([.03 - .012 + i * .0013, y + Math.cos(a) * .017, z + Math.sin(a) * .017]) }
    cord(k, P, rope, wrap, .0045, 5, .5, .03)
  }
}
