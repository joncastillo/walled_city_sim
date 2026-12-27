import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A spun metal cone shade on a short bracket arm, its bulb showing under the rim, as on the post in
// public/references/study-5.jpg. Origin on the wall at the arm's plate; the arm reaches toward -z.
export function coneLamp(reach = .34, radius = .15) {
  const g = new T.Group(), iron = aged('#55534a'), end = -reach
  box(g, [0, 0, -.008], [.07, .12, .016], iron)
  rod(g, [0, 0, -.01], [0, .07, end], .012, iron, 10)
  rod(g, [0, -.05, -.012], [0, .045, end * .62], .007, iron, 8)
  wire(g, [[.014, -.03, -.012], [.016, .0, end * .4], [.012, .066, end * .92], [0, .075, end]], .004, '#1d1c19')
  const shade = new T.Mesh(new T.CylinderGeometry(.032, radius, .11, 24, 1, true),
    new T.MeshStandardMaterial({ color: '#8b8d86', roughness: .42, metalness: .6, side: T.DoubleSide }))
  shade.position.set(0, .012, end)
  g.add(shade)
  rod(g, [0, .062, end], [0, .1, end], .03, iron, 12)
  const rim = new T.Mesh(new T.TorusGeometry(radius, .006, 6, 32), iron)
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, -.044, end)
  g.add(rim)
  const bulb = new T.Mesh(new T.SphereGeometry(.035, 14, 10), new T.MeshStandardMaterial({ color: '#d9d2bc', roughness: .2 }))
  bulb.position.set(0, -.035, end)
  g.add(bulb)
  return g
}
