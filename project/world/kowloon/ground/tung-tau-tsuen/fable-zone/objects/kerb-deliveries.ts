import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { carton } from '../../../../../../components/props/carton'
import { cellUV, parts, seeded, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { gasCylinder } from './cyclist-gas-cylinder'
import { bake, cord } from './kerb-bikes-parts'
import { BARROW, sackBarrow } from './kerb-deliveries-barrow'
import { bottles, bottleSpots, crate, CRATE } from './kerb-deliveries-crates'
import { cell, kerbSkins } from './kerb-deliveries-skins'

// A delivery just set down on the pavement at the kerb (the road is toward -z, the shops toward +z): five
// cartons tied with pink raffia in two piles, a sack barrow leant back against them, two crates of soft drinks,
// a block of ice on a wet sack with the ice man's tongs, three full gas cylinders, and the delivery note on a
// carton under a lump of concrete. Brief: ../plan.ts. All of it stands within x -1.2 to 1.2, z -0.5 to 0.5 and
// under 1.4 m. No photograph shows this delivery: what was set down, every firm and every label are invented.
// Preview: ?preview=fable&object=kerb-deliveries&view=front.
const BOX = { w: .42, h: .28, d: .3 }
// The piles' road face, which the barrow leans on.
const FACE = .06

const at = (x: number, y: number, z: number, turn = 0) => new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(turn))

// A length of raffia lying flat on a surface: a ribbon through points, its width across the given direction.
function ribbon(k: Parts, points: V3[], across: V3, wide = .012) {
  const { gloss } = kerbSkins(), a = new T.Vector3(...across).multiplyScalar(wide / 2), n = points.length
  k.put(gloss, cellUV(sheet(n, 2, (i, j) => { const p = points[i]; return [[p[0] + a.x * (j * 2 - 1), p[1] + a.y * (j * 2 - 1), p[2] + a.z * (j * 2 - 1)], [j, i / (n - 1)], null] }), cell('raffia')))
}

// One carton's raffia, in the carton's own space (its base on y 0): a band round it each way, crossed and
// knotted on top with a loop left to carry it by and two frayed ends.
function raffia(k: Parts, place: T.Matrix4, seed: number) {
  const { gloss } = kerbSkins(), r = seeded(seed), tie = parts(), { w, h, d } = BOX, e = .0035
  const x0 = (r() - .5) * .08, z0 = (r() - .5) * .05, top = h + .016
  // Over the top the band rides on the lifted flaps; down the sides it lies on the board's belly.
  const over = (half: number, fixed: number, alongX: boolean): V3[] => {
    const pts: [number, number][] = [[-half - e, .004], [-half - e - .004, h * .5], [-half - e, h - .004], [-half + .012, top - .004], [-half * .4, top + .002], [0, top + .004], [half * .4, top + .002], [half - .012, top - .004], [half + e, h - .004], [half + e + .004, h * .5], [half + e, .004]]
    return pts.map(([s, y]) => alongX ? [s, y, fixed] : [fixed, y, s])
  }
  ribbon(tie, over(w / 2, z0, true), [0, 0, 1])
  ribbon(tie, over(d / 2, x0, false), [1, 0, 0])
  // The knot, the carrying loop and the ends.
  tie.put(gloss, cellUV(new T.SphereGeometry(.009, 8, 6), cell('raffia')), [x0, top + .008, z0], [0, 0, 0], [1.3, .8, 1.3])
  const turn = r() * 3
  cord(tie, gloss, cell('raffia'), [[x0, top + .008, z0], [x0 + Math.cos(turn) * .045, top + .05, z0 + Math.sin(turn) * .045], [x0 + Math.cos(turn) * .012, top + .085, z0 + Math.sin(turn) * .012], [x0 - Math.cos(turn) * .04, top + .048, z0 - Math.sin(turn) * .04], [x0, top + .01, z0]], .0032, 4, .5, .2)
  for (const s of [1.3, 3.9]) cord(tie, gloss, cell('raffia'), [[x0, top + .008, z0], [x0 + Math.cos(turn + s) * .035, top + .012, z0 + Math.sin(turn + s) * .035], [x0 + Math.cos(turn + s) * .07, top + .003, z0 + Math.sin(turn + s) * .07]], .003, 4, .5, .2)
  bake(k, tie.finish('raffia'), place)
}

// The ice man's tongs lying on the block: two forged arms on a rivet, a ring to each hand, the points turned in.
function tongs(k: Parts, place: T.Matrix4) {
  const { goods } = kerbSkins(), t = parts(), iron = cell('iron')
  for (const s of [-1, 1]) {
    const y = s > 0 ? .008 : 0
    cord(t, goods, iron, [[-.2, y, -s * .05], [-.1, y, -s * .03], [0, y, 0], [.09, y, s * .075], [.17, y, s * .085], [.215, y - .004, s * .05], [.222, y - .02, s * .028]], .0055, 6, .5, .1)
    const ring: V3[] = []
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ring.push([-.232 + Math.cos(a) * .032, y, -s * .056 + Math.sin(a) * .026]) }
    cord(t, goods, iron, ring, .005, 6, .5, .1, true)
  }
  t.put(goods, cellUV(new T.CylinderGeometry(.009, .009, .024, 8), iron), [0, .004, 0])
  bake(k, t.finish('ice-tongs'), place)
}

export function build(): T.Object3D {
  const k = parts(), g = new T.Group(), s = kerbSkins(), r = seeded(59)
  g.name = 'kerb-deliveries'

  // Cartons: a pile of three and a pile of two, none quite square on the one below.
  const piles: [number, number, number][] = [[-.8, .21, 3], [-.365, .215, 2]]
  let seed = 7
  for (const [x, z, high] of piles) for (let n = 0; n < high; n++) {
    while (seed % 3 === 0) seed++
    const turn = (r() - .5) * .07, px = x + (r() - .5) * .014, pz = z + (r() - .5) * .012, y = n * (BOX.h + .012)
    const box = carton(BOX.w, BOX.h, BOX.d, seed, { tone: seed % 2, mark: 1 + seed % 2, dirt: 1 })
    box.position.set(px, y, pz); box.rotation.y = turn
    g.add(box)
    raffia(k, at(px, y, pz, turn), seed++)
  }
  // The delivery note on the lower pile, a lump of concrete on it against the wind; one corner lifts.
  const noteY = 2 * (BOX.h + .012) + .012, note = sheet(7, 6, (i, j) => {
    const u = j / 5, v = i / 6, lift = .09 * Math.max(0, u + v - 1.45) ** 1.6 + .0025 * Math.sin(u * 5) * Math.sin(v * 4)
    return [[(u - .5) * .15, lift, (v - .5) * .2], [u, 1 - v], null]
  })
  k.put(s.goods, cellUV(note, cell('note')), [-.265, noteY, .2], [0, Math.PI + .3, 0])
  const lump = new T.IcosahedronGeometry(1, 2), lp = lump.attributes.position, luv = lump.attributes.uv
  for (let i = 0; i < lp.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(lp, i), bump = 1 + .16 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 4 + 2) + .12 * Math.sin(v.z * 7 + v.x * 3)
    lp.setXYZ(i, v.x * .05 * bump, Math.max(-.012, v.y * .032 * bump), v.z * .04 * bump)
    luv.setXY(i, .5 + v.x * .45, .5 + v.z * .45)
  }
  lump.computeVertexNormals()
  k.put(s.goods, cellUV(lump, cell('stone')), [-.25, noteY + .014, .225], [0, .8, 0])

  // The barrow leant back on its wheels against the taller pile, its back to the cartons.
  const tilt = .27, touch = 3 * (BOX.h + .012) - BARROW.wheel, along = (touch - BARROW.rail * Math.sin(tilt)) / Math.cos(tilt)
  const reach = along * Math.sin(tilt) - BARROW.rail * Math.cos(tilt) + .016
  sackBarrow(k, at(-.72, 0, FACE - reach - BARROW.axleZ, Math.PI), tilt)

  // Two crates of drinks, one on the other and skewed: orange below, sarsaparilla on top with two slots empty.
  const low = at(.2, 0, .215, .04), high = at(.215, CRATE.high + .004, .205, -.13)
  crate(k, low, 31); crate(k, high, 37)
  g.add(bottles('orange', bottleSpots(low, 41)), bottles('sarsi', bottleSpots(high, 43, [4, 17])))

  // Ice: a sawn block standing on a folded sack so that it does not pick up the street, the tongs on top, the
  // melt running to the kerb.
  const sack = new T.SphereGeometry(1, 20, 12), sp = sack.attributes.position, suv = sack.attributes.uv
  const soft = (n: number, e: number) => Math.sign(n) * Math.abs(n) ** e
  for (let i = 0; i < sp.count; i++) {
    const x = soft(sp.getX(i), .4), y = soft(sp.getY(i), .7), z = soft(sp.getZ(i), .4), a = Math.atan2(z, x)
    // Folded in three, not square: an uneven edge, the folds showing as steps, one corner turned back.
    const edge = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 7), fold = .03 + .014 * Math.sin(x * 4 + 1) + (x > .55 && z > .35 ? .018 : 0)
    sp.setXYZ(i, x * .33 * edge, (y * .5 + .5) * fold * (1 + .25 * Math.sin(x * 9 + z * 6)), z * .21 * edge)
    suv.setXY(i, x * .5 + .5, z * .5 + .5)
  }
  sack.computeVertexNormals()
  k.put(s.goods, cellUV(sack, cell('sack')), [.22, .002, -.24], [0, .06, 0])
  const ice = new RoundedBoxGeometry(.5, .23, .25, 4, .022), ip = ice.attributes.position
  // Melting has slumped the corners and hollowed the faces a little.
  for (let i = 0; i < ip.count; i++) { const x = ip.getX(i) / .25, y = ip.getY(i) / .115, z = ip.getZ(i) / .125; ip.setXYZ(i, ip.getX(i) * (1 - .03 * y * y - .02 * z * z), ip.getY(i) * (1 - .04 * x * x * z * z), ip.getZ(i) * (1 - .035 * x * x)) }
  ice.computeVertexNormals()
  const block = new T.Mesh(ice, s.ice)
  block.name = 'kerb-ice'
  block.position.set(.22, .028 + .115, -.24); block.rotation.y = .06
  g.add(block)
  tongs(k, at(.2, .028 + .23 + .006, -.235, .5))
  const melt = new T.Mesh(new T.PlaneGeometry(1.05, .62).rotateX(-Math.PI / 2).rotateY(Math.PI), s.wet)
  melt.name = 'kerb-melt'
  melt.position.set(.24, .013, -.185)
  g.add(melt)

  // Three full cylinders, sealed, stood close together.
  gasCylinder(k, [.77, 0, .2], [0, 1.1, 0], 0, true)
  gasCylinder(k, [1.03, 0, .03], [0, -2, 0], 0, true)
  gasCylinder(k, [.75, 0, -.14], [0, 3.6, 0], 1, true)

  g.add(k.finish('kerb-deliveries'))
  // Soft shade under each group.
  for (const [x, z, w, d] of [[-.6, .08, 1.15, .82], [.22, .03, .78, .8], [.84, .03, .7, .78]]) {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), groundShade())
    shade.position.set(x, .011, z)
    shade.name = 'kerb-deliveries-shade'
    g.add(shade)
  }
  return g
}
