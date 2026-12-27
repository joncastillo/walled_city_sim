import * as T from 'three'
import { box, random, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import { openTeaBrick, teaBrick, teaParcel } from '../../../../components/retail/tea-brick'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Split bamboo string pulled tight over a stack: straight runs that turn sharply at the edges, not a loose curve.
function tie(g: T.Group, points: [number, number, number][], material: T.Material) {
  const path = new T.CurvePath<T.Vector3>(), at = points.map(p => new T.Vector3(...p))
  for (let i = 1; i < at.length; i++) path.add(new T.LineCurve3(at[i - 1], at[i]))
  g.add(new T.Mesh(new T.TubeGeometry(path, 96, .0017, 5), material))
}

// Pressed tea tied by fours, on a slatted board off the wet floor under the lowest shelf edge.
export function teaBricks() {
  const g = new T.Group(), r = random(1221), wood = reclaimed(4)
  const bamboo = new T.MeshStandardMaterial({ color: '#b08a4a', roughness: .55 })
  const shade = contactShadow(.58, .22, .002)
  shade.position.set(2.69, shade.position.y, .5)
  g.add(shade)
  for (const x of [2.46, 2.69, 2.92]) box(g, [x, .011, .5], [.025, .022, .15], wood)
  for (const z of [-.052, 0, .052]) box(g, [2.69, .028, .5 + z], [.52, .012, .044], wood)
  const deck = .034
  for (let stack = 0; stack < 2; stack++) {
    const x = 2.54 + stack * .17, count = 4 - stack
    for (let i = 0; i < count; i++) {
      const brick = teaBrick(stack * 4 + i)
      brick.position.set(x + (r() - .5) * .005, deck + i * .041, .5)
      brick.rotation.y = (r() - .5) * .03
      g.add(brick)
    }
    // Tied both ways, the string drawn down over the edges, knotted on top.
    const top = deck + count * .041 + .0015, low = deck + .001, turn = .004
    tie(g, [[x, low, .554], [x, top - turn, .554], [x, top, .554 - turn], [x, top, .446 + turn], [x, top - turn, .446], [x, low, .446]], bamboo)
    tie(g, [[x - .08, low, .5], [x - .08, top - turn, .5], [x - .08 + turn, top + .002, .5],
      [x + .08 - turn, top + .002, .5], [x + .08, top - turn, .5], [x + .08, low, .5]], bamboo)
    // The knot and its two loose ends.
    wire(g, [[x - .004, top + .002, .5], [x, top + .006, .503], [x + .004, top + .002, .5], [x, top + .003, .497]], .0022, bamboo)
    wire(g, [[x, top + .004, .502], [x + .006, top + .006, .514], [x + .016, top + .002, .524]], .0012, bamboo)
    wire(g, [[x, top + .004, .502], [x - .008, top + .007, .51], [x - .012, top + .002, .527]], .0012, bamboo)
  }
  // Parcels stand on the stacks, clear of the knots, and the opened brick the keeper breaks samples from.
  for (const [x, count, z] of [[2.502, 4, .486], [2.674, 3, .49], [2.746, 3, .511]]) {
    const parcel = teaParcel()
    parcel.position.set(x, deck + count * .041 + .0052, z)
    parcel.rotation.set(0, (r() - .5) * .4, (r() - .5) * .04)
    g.add(parcel)
  }
  const open = openTeaBrick()
  open.position.set(2.874, deck, .5)
  open.scale.setScalar(.82)
  g.add(open)
  return tag(g, 'shop-tea')
}
