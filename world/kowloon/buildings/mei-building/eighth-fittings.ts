// Small fixed fittings of 8/F: stair, toilets, partition and windows. Added after the building is lit, so none of the
// baked meshes move. Placed against the built walls; make and wear are inferred. Each block is keyed by review name.
import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../../engine/objects'
import { floorPlan, windowsOn } from './layout'
import { floorY, inner } from './plan'

export function eighthFittings(root: T.Object3D, wanted: Set<string>) {
  const g = new T.Group(), y = floorY(8), r = random(881)
  const iron = paint('#4a4640'), rust = paint('#6a4026'), brass = paint('#9c7f3e'), wood = paint('#4e3420'), grime = paint('#2b271f')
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
  // Toilets. Their back wall stands at z 3.045.
  const back = 3.04
  if (wanted.has('toilet-pan')) {
    // Ribbed footrests either side of the pan and the cistern's chain with its wooden grip.
    for (const s of [-1, 1]) {
      box(g, [-5.57 + s * .2, y + .03, 2.72], [.11, .05, .27], paint('#8d8a80'))
      for (let k = 0; k < 5; k++) box(g, [-5.57 + s * .2, y + .058, 2.62 + k * .05], [.1, .008, .016], paint('#5f5c54'))
    }
    for (let k = 0; k < 30; k++) { const link = new T.Mesh(new T.TorusGeometry(.009, .0024, 4, 8).scale(1, 1.5, 1), iron); link.position.set(-5.34, y + 1.95 - k * .022, back - .05); link.rotation.y = k % 2 ? Math.PI / 2 : 0; g.add(link) }
    rod(g, [-5.34, y + 1.2, back - .05], [-5.34, y + 1.3, back - .05], .019, wood, 10)
    rod(g, [-5.34, y + 1.96, back], [-5.34, y + 1.96, back - .06], .008, iron, 6)
  }
  if (wanted.has('toilet-seated')) {
    // Seat hinges, the cistern's supply pipe with its stop tap, and a paper roll on a wire holder.
    for (const s of [-1, 1]) box(g, [-4.5 + s * .08, y + .43, 2.92], [.035, .018, .04], brass)
    rod(g, [-4.26, y + .02, back - .03], [-4.26, y + .78, back - .03], .011, paint('#8b8c84'), 8)
    rod(g, [-4.26, y + .78, back - .03], [-4.38, y + .78, back - .03], .011, paint('#8b8c84'), 8)
    rod(g, [-4.29, y + .42, back - .03], [-4.23, y + .42, back - .03], .024, brass, 10)
    rod(g, [-4.26, y + .42, back - .03], [-4.26, y + .42, back - .09], .008, rust, 6)
    rod(g, [-4.17, y + .68, back - .07], [-4.05, y + .68, back - .07], .05, paint('#d8d3c4'), 16)
    wire(g, [[-4.19, y + .68, back], [-4.19, y + .68, back - .07], [-4.04, y + .68, back - .07]], .004, '#77766e')
  }
  if (wanted.has('toilet-shower')) {
    // A striped towel over a short rail and a wire soap rack with its bar.
    rod(g, [-4.28, y + 1.22, back - .045], [-3.94, y + 1.22, back - .045], .01, brass, 8)
    box(g, [-4.11, y + 1.0, back - .06], [.27, .45, .012], paint('#c9bfa4'))
    box(g, [-4.11, y + 1.11, back - .033], [.27, .23, .012], paint('#c9bfa4'))
    for (const h of [.84, .89]) box(g, [-4.11, y + h, back - .068], [.272, .02, .004], paint('#8c4a3c'))
    box(g, [-4.66, y + 1.12, back - .05], [.16, .008, .09], iron)
    wire(g, [[-4.74, y + 1.12, back - .095], [-4.74, y + 1.16, back - .095], [-4.58, y + 1.16, back - .095], [-4.58, y + 1.12, back - .095]], .003, '#77766e')
    box(g, [-4.66, y + 1.142, back - .05], [.085, .034, .055], paint('#b9a94a'))
  }
  if (wanted.has('toilet-bucket')) {
    // The bucket's wire bail and grip, and the wet floor it has slopped.
    const bail = new T.Mesh(new T.TorusGeometry(.125, .004, 6, 28, Math.PI), iron)
    bail.position.set(-4.73, y + .29, 2.68); bail.rotation.x = -.5; g.add(bail)
    rod(g, [-4.76, y + .398, 2.62], [-4.70, y + .398, 2.62], .011, wood, 8)
    const wet = new T.MeshStandardMaterial({ color: '#2e342f', roughness: .12, transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    for (const [dx, dz, s] of [[0, 0, .19], [.13, -.11, .09], [-.09, -.15, .06]]) {
      const pool = new T.Mesh(new T.CircleGeometry(s, 24), wet)
      pool.rotation.x = -Math.PI / 2; pool.position.set(-4.73 + dx, y + .016 + s * .002, 2.68 + dz); g.add(pool)
    }
  }
  if (wanted.has('toilet-basin')) {
    // Under each basin a bottle trap running into its wall.
    const lead = paint('#7d7f78')
    for (const [x, wall] of [[-5.14, -4.9], [-3.93, -3.79]]) {
      rod(g, [x, y + .74, 2.16], [x, y + .52, 2.16], .02, lead, 10)
      rod(g, [x, y + .57, 2.16], [x, y + .48, 2.16], .037, lead, 12)
      rod(g, [x, y + .54, 2.16], [wall, y + .54, 2.16], .018, lead, 10)
      rod(g, [wall - .012, y + .54, 2.16], [wall, y + .54, 2.16], .045, iron, 14)
    }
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
  if (wanted.has('toilet-walls')) {
    // A black mould line at the foot of the tiles and two hooks with a wash cloth.
    for (let x = -6.14; x < -3.9; x += .07) box(g, [x, y + .02 + r() * .012, back + .002], [.072, .025 + r() * .045, .002], grime)
    for (const x of [-5.02, -4.86]) wire(g, [[x, y + 1.55, back], [x, y + 1.53, back - .04], [x, y + 1.56, back - .055]], .004, '#4a4640')
    box(g, [-5.02, y + 1.38, back - .035], [.11, .3, .012], paint('#54707c'))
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
