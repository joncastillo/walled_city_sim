import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel, rope } from './finish'

// P61: the swing put up on a roof. Two pipe posts in cast footings, raked stays, a top rail joined with screwed
// elbows, two hemp ropes on shackles and a board knotted through them. Base at the origin, the seat facing +Z.
export function roofSwing() {
  const g = new T.Group(), top = 1.55, half = .55
  const paint = paintedSteel('#7f918c'), bare = paintedSteel('#6a5445', 2.5, 12), foot = oldConcrete('#a49f90')
  const hemp = oldTimber('#8d7752', 21), board = oldTimber('#8a6a46')
  const tube = (from: XYZ, to: XYZ, r: number, m: T.Material = paint) => rod(g, from, to, r, m, 14)
  const ring = (at: XYZ, r: number, gauge: number, turn: XYZ = [0, 0, 0], m: T.Material = bare) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, gauge, 8, 18), m)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    g.add(mesh)
  }
  const block = (at: XYZ, size: XYZ, m: T.Material, round = .012) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 2, round), m)
    mesh.position.set(...at)
    g.add(mesh)
    return mesh
  }
  // A cast pad with its plate and two anchor nuts, rust bled into the concrete round them.
  const footing = (x: number, w: number, d: number) => {
    block([x, .035, 0], [w, .07, d], foot, .018)
    block([x, .074, 0], [w * .5, .009, d * .42], bare, .003)
    for (const s of [-1, 1]) tube([x + s * w * .18, .076, s * d * .12], [x + s * w * .18, .095, s * d * .12], .011, bare)
    const stain = floorMark(w * 1.7, d * 1.7, '96,56,26', .42, 7)
    stain.position.set(x, .002, 0)
    const shade = contactShadow(w * 1.45, d * 1.45)
    shade.position.x = x
    g.add(stain, shade)
  }
  for (const s of [-1, 1]) {
    const x = s * half, out = s * (half + .6)
    footing(x, .26, .3)
    tube([x, .07, 0], [x, top - .045, 0], .034)
    // The wet foot has lost its paint.
    tube([x, .074, 0], [x, .2, 0], .0348, bare)
    ring([x, .09, 0], .037, .009, [Math.PI / 2, 0, 0])
    // Elbow: a short bend with a collar at each mouth.
    const bend = new T.Mesh(new T.TorusGeometry(.045, .042, 12, 12, Math.PI / 2), paint)
    bend.position.set(x - s * .045, top - .045, 0)
    bend.rotation.y = s > 0 ? 0 : Math.PI
    g.add(bend)
    ring([x, top - .052, 0], .04, .009, [Math.PI / 2, 0, 0])
    ring([x - s * .052, top, 0], .04, .009, [0, Math.PI / 2, 0])
    // The stay, clamped round the post and bolted to its own small pad.
    footing(out, .15, .17)
    tube([x, top * .86, 0], [out, .075, 0], .018)
    ring([x, top * .86, 0], .04, .011, [Math.PI / 2, 0, 0])
    tube([x + s * .02, top * .86, -.055], [x + s * .02, top * .86, .055], .008, bare)
    // Rope: an eye strap round the rail, a shackle through it, the hemp served where it turns back.
    const at = s * .19
    ring([at, top, 0], .04, .01, [0, Math.PI / 2, 0])
    ring([at, top - .062, 0], .024, .007)
    rope(g, [[at, top - .082, 0], [at + s * .004, top * .62, .006], [at + s * .012, .475, .012]], .0115, hemp)
    tube([at, top - .14, 0], [at + s * .0006, top - .09, .0005], .015, hemp)
    // Through the board and stopped with a knot.
    tube([at + s * .012, .475, .012], [at + s * .012, .42, .012], .009, hemp)
    for (const [dy, tilt] of [[0, .4], [-.014, -.5]]) ring([at + s * .012, .412 + dy, .012], .012, .009, [Math.PI / 2 + tilt, 0, 0], hemp)
    tube([at + s * .012, .41, .012], [at + s * .03, .35, .03], .005, hemp)
  }
  tube([-half + .045, top, 0], [half - .045, top, 0], .033)
  // The seat hangs a hair out of level, its edges worn round, two cleats screwed under it.
  const seat = block([0, .45, .012], [.46, .032, .19], board, .013)
  seat.rotation.z = .022
  for (const x of [-.14, .14]) block([x, .427 + x * .022, .012], [.035, .018, .17], oldTimber('#6d5438', 31), .005)
  for (const x of [-.14, .14]) for (const z of [-.04, .064]) tube([x, .466 + x * .022, z], [x, .4685 + x * .022, z], .006, bare)
  // Heels have scraped the slab pale and grimy beneath.
  const scuff = floorMark(.62, .42, '74,62,46', .24)
  scuff.position.set(0, .0025, .06)
  g.add(scuff)
  return joined(g)
}
