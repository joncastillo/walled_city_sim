import * as T from 'three'
import { rod, wire } from '../../../engine/objects'

// A small round bamboo cage with a domed top and one bird, hung from the hook at the origin.
export function birdCage(drop = .18) {
  const g = new T.Group(), cane = '#8a6434', dark = '#4a331c'
  const radius = .13, top = -drop, floor = top - .3, shoulder = top - .09
  wire(g, [[0, 0, 0], [.018, -.015, 0], [0, -.04, 0]], .004, '#6a6a62')
  rod(g, [0, -drop, 0], [0, -.038, 0], .0025, '#6a6a62', 4)
  for (const [y, r, gauge] of [[floor, radius, .008], [floor + .035, radius, .004], [shoulder, radius, .005]]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, gauge, 5, 24), new T.MeshStandardMaterial({ color: dark, roughness: .6 }))
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    g.add(ring)
  }
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9, x = Math.cos(a), z = Math.sin(a)
    wire(g, [[x * radius, floor, z * radius], [x * radius, shoulder, z * radius], [x * radius * .66, top - .025, z * radius * .66], [0, top, 0]], .0028, cane)
  }
  rod(g, [0, floor - .012, 0], [0, floor, 0], radius, dark, 24)
  rod(g, [-radius, floor + .1, 0], [radius, floor + .1, 0], .005, cane, 6)
  for (const x of [-.07, .085]) rod(g, [x, floor + .03, .05], [x, floor + .06, .05], .02, '#d8d0bc', 12)
  const feather = new T.MeshStandardMaterial({ color: '#8c7a3c', roughness: .9 })
  const body = new T.Mesh(new T.SphereGeometry(.03, 10, 8), feather)
  body.scale.set(1.35, 1, .9)
  body.position.set(.01, floor + .135, 0)
  body.rotation.z = .5
  const head = new T.Mesh(new T.SphereGeometry(.019, 8, 6), feather)
  head.position.set(.045, floor + .165, 0)
  g.add(body, head)
  rod(g, [.06, floor + .165, 0], [.078, floor + .16, 0], .005, '#c8902c', 5)
  rod(g, [-.018, floor + .122, 0], [-.085, floor + .1, 0], .008, '#5a4c28', 5)
  return g
}
