import * as T from 'three'
import { rod, wire, paint } from '../../../engine/objects'

// A small round bamboo cage with a domed top and one bird, hung from the hook at the origin.
export function birdCage(drop = .18) {
  const g = new T.Group(), cane = '#8a6434', dark = '#4a331c'
  // Taller than wide with a low rounded top and an even grid, as the panorama drawing shows it.
  const radius = .125, top = -drop, floor = top - .36, shoulder = top - .065
  wire(g, [[0, 0, 0], [.018, -.015, 0], [0, -.04, 0]], .004, '#6a6a62')
  rod(g, [0, -drop, 0], [0, -.038, 0], .0025, '#6a6a62', 4)
  for (const [y, r, gauge] of [[floor, radius, .009], [floor + .074, radius, .0045], [floor + .148, radius, .0045], [floor + .222, radius, .0045], [shoulder, radius, .007]]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, gauge, 5, 24), paint(dark))
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    g.add(ring)
  }
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI / 7, x = Math.cos(a), z = Math.sin(a)
    wire(g, [[x * radius, floor, z * radius], [x * radius, shoulder, z * radius], [x * radius * .8, top - .018, z * radius * .8], [0, top, 0]], .0038, cane)
  }
  rod(g, [0, top - .004, 0], [0, top + .018, 0], .016, dark, 10)
  rod(g, [0, floor - .03, 0], [0, floor, 0], radius * 1.03, dark, 24)
  rod(g, [-radius, floor + .1, 0], [radius, floor + .1, 0], .005, cane, 6)
  for (const x of [-.07, .085]) rod(g, [x, floor + .03, .05], [x, floor + .06, .05], .02, '#d8d0bc', 12)
  const feather = paint('#8c7a3c')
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
