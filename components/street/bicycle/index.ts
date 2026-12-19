import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../engine/objects'
import { bikePaint, bikeRubber, bikeSaddle, bikeSteel } from '../../../materials/shop-metal'


export function bicycle(color: string, stepThrough: boolean) {
  const g = new T.Group(), rubber = bikeRubber(), steel = bikeSteel(), saddle = bikeSaddle(), frame = bikePaint(color)
  for (const x of [-.52, .52]) {
    for (const [radius, thickness, finish] of [[.321, .019, rubber], [.299, .009, steel]] as const) {
      const wheel = new T.Mesh(new T.TorusGeometry(radius, thickness, 6, 36), finish)
      wheel.position.set(x, .34, 0)
      g.add(wheel)
    }
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 12
      const dx = .3 * Math.cos(a), dy = .3 * Math.sin(a)
      rod(g, [x - dx, .34 - dy, 0], [x + dx, .34 + dy, 0], .002, steel, 4)
    }
    rod(g, [x, .34, -.055], [x, .34, .055], .022, steel)
  }
  const crank: XYZ = [-.08, .29, 0], stem: XYZ = [.356, .817, 0]
  const seat: XYZ = [-.223, .812, 0]
  rod(g, crank, stem, .022, frame)
  rod(g, crank, seat, .019, frame)
  rod(g, stepThrough ? [-.128, .462, 0] : seat, stem, .017, frame)
  for (const z of [-.046, .046]) {
    rod(g, [.52, .34, z], stem, .015, frame)
    rod(g, [-.52, .34, z], seat, .011, frame)
    rod(g, [-.52, .34, z], crank, .011, frame)
    rod(g, [-.52, .34, z], [-.694, .726, z], .007, steel)
  }
  for (const z of [-.072, -.024, .024, .072]) rod(g, [-.73, .726, z], [-.335, .726, z], .006, steel, 5)
  for (const x of [-.73, -.53, -.335]) rod(g, [x, .726, -.078], [x, .726, .078], .007, steel, 5)
  rod(g, seat, [-.25, .91, 0], .015, steel)
  // A sprung leather saddle: a broad rounded seat drawing in to a narrow nose.
  const shape = new T.Shape()
  shape.moveTo(-.34, 0)
  shape.bezierCurveTo(-.35, .075, -.285, .095, -.235, .07)
  shape.bezierCurveTo(-.19, .032, -.13, .024, -.085, .018)
  shape.quadraticCurveTo(-.06, 0, -.085, -.018)
  shape.bezierCurveTo(-.13, -.024, -.19, -.032, -.235, -.07)
  shape.bezierCurveTo(-.285, -.095, -.35, -.075, -.34, 0)
  const seatTop = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .018, bevelSize: .009, bevelThickness: .012, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, .91, 0), saddle)
  g.add(seatTop)
  for (const z of [-.04, .04]) rod(g, [-.3, .91, z], [-.25, .875, z * .4], .006, steel, 5)
  // Mudguards over both wheels and a bell by the grip.
  for (const [x, from, sweep] of [[-.52, .15, 2.55], [.52, .5, 1.9]] as const) {
    const guard = new T.Mesh(new T.TorusGeometry(.352, .014, 4, 24, sweep), frame)
    guard.position.set(x, .34, 0)
    guard.rotation.z = from
    guard.scale.z = 2.2
    g.add(guard)
  }
  const bell = new T.Mesh(new T.SphereGeometry(.028, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel)
  bell.position.set(.33, 1.012, .11)
  g.add(bell)
  rod(g, stem, [.355, .986, 0], .017, steel)
  wire(g, [[.23, 1, -.25], [.35, .986, -.14], [.35, .986, .14], [.23, 1, .25]], .013, steel)
  for (const s of [-1, 1]) {
    rod(g, [.23, 1, s * .25], [.31, .992, s * .18], .02, rubber)
    rod(g, [-.08, .29, s * .056], [-.08, .29 + s * .148, s * .056], .012, steel)
    // A rattrap pedal: two rubber blocks in a thin steel cage.
    for (const k of [-.026, .026]) box(g, [-.08 + k, .29 + s * .148, s * .105], [.018, .022, .09], rubber)
    for (const k of [-.046, .046]) box(g, [-.08, .29 + s * .148, s * .105 + k], [.08, .01, .006], steel)
  }
  rod(g, [-.08, .29, .04], [-.08, .29, .055], .09, steel, 18)
  for (const s of [-1, 1])
    rod(g, [-.52, .34 + s * .026, .05], [-.08, .29 + s * .085, .05], .006, rubber)
  rod(g, [-.19, .306, 0], [-.29, 0, .16], .01, steel)
  return g
}
