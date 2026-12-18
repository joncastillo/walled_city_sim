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
  box(g, [-.532, .726, 0], [.395, .022, .154], steel)
  rod(g, seat, [-.25, .91, 0], .015, steel)
  box(g, [-.262, .918, 0], [.15, .05, .16], saddle)
  box(g, [-.14, .912, 0], [.1, .04, .07], saddle)
  rod(g, stem, [.355, .986, 0], .017, steel)
  wire(g, [[.23, 1, -.25], [.35, .986, -.14], [.35, .986, .14], [.23, 1, .25]], .013, steel)
  for (const s of [-1, 1]) {
    rod(g, [.23, 1, s * .25], [.31, .992, s * .18], .02, rubber)
    rod(g, [-.08, .29, s * .056], [-.08, .29 + s * .148, s * .056], .012, steel)
    box(g, [-.08, .29 + s * .148, s * .105], [.066, .025, .098], rubber)
  }
  rod(g, [-.08, .29, .04], [-.08, .29, .055], .09, steel, 18)
  for (const s of [-1, 1])
    rod(g, [-.52, .34 + s * .026, .05], [-.08, .29 + s * .085, .05], .006, rubber)
  rod(g, [-.19, .306, 0], [-.29, 0, .16], .01, steel)
  return g
}
