import * as T from 'three'
import { Parts } from './lot-1-kit'
import { finishes } from './lot-1-paint'

// Small things the people of the west shops hold: bowls, a spoon, chopsticks, a feather duster, a plastic pail.
// All are ordinary household ware of the time, built from memory and not from a record of these shops.
const lathe = (pts: [number, number][], sides = 14) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), sides)

// A rice bowl of white ware with a blue line under the rim, filled to near the top. Origin: the middle of its foot.
export function bowl(fill: string, size = 1) {
  const p = new Parts(finishes().plain, .3)
  p.add(lathe([[0, 0], [.032, 0], [.034, .012], [.05, .03], [.066, .058], [.07, .062], [.063, .056], [.04, .018], [0, .016]]), '#eeece4')
  p.add(new T.TorusGeometry(.0672, .0022, 4, 16).rotateX(Math.PI / 2).translate(0, .054, 0), '#2f4f93')
  p.add(new T.CircleGeometry(.06, 14).rotateX(-Math.PI / 2).translate(0, .05, 0), fill)
  const mesh = p.mesh('bowl')
  mesh.scale.setScalar(size)
  return mesh
}

// A china spoon, bowl end at the origin, the handle running back along +z and up.
export function spoon() {
  const p = new Parts(finishes().plain, .3)
  p.add(new T.SphereGeometry(.02, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, .5, 1.3), '#f0eee6')
  p.add(new T.CircleGeometry(.018, 8).rotateX(-Math.PI / 2).scale(1, 1, 1.3).translate(0, -.002, 0), '#e9e2cc')
  p.add(new T.BoxGeometry(.014, .004, .1).rotateX(-.3).translate(0, .012, .07), '#f0eee6')
  return p.mesh('spoon')
}

// A feather duster: a cane with brown cock feathers bound to its far half. Origin: the hand end; it points along +y.
export function duster() {
  const p = new Parts(finishes().plain, .3)
  p.rod([0, -.06, 0], [0, .5, 0], .006, '#b89a5a', 6)
  for (let i = 0; i < 26; i++) {
    const y = .22 + (i % 13) * .022, a = i * 2.4, out = .05 + (i % 3) * .012
    p.add(new T.ConeGeometry(.016, .11, 4).scale(1, 1, .3).rotateZ(-1.1).rotateY(a).translate(Math.cos(a) * out * .5, y + .02, -Math.sin(a) * out * .5), ['#5a3a22', '#7a4a26', '#3a2a1c'][i % 3])
  }
  p.add(new T.TorusGeometry(.007, .003, 4, 8).translate(0, -.065, 0), '#b3261e')
  return p.mesh('duster')
}

// A plastic pail hanging from its wire handle. Origin: the top of the handle, where the fingers hook it.
export function pail(color: string) {
  const g = new T.Group(), f = finishes(), p = new Parts(f.plain, .5), wire = new Parts(f.iron, .3), drop = .17
  p.add(lathe([[0, .004], [.095, .004], [.1, 0], [.104, .01], [.128, .24], [.134, .24], [.134, .248], [.124, .248], [.1, .014], [0, .012]], 16).translate(0, -drop - .24, 0), color)
  wire.add(new T.TorusGeometry(.131, .003, 4, 16, Math.PI).scale(1, drop / .131, 1).translate(0, -drop, 0), '#b9b6ac')
  p.add(new T.CylinderGeometry(.012, .012, .09, 8).rotateZ(Math.PI / 2), '#e9e6da')
  g.add(p.mesh('pail'), wire.mesh('pail-handle'))
  return g
}
