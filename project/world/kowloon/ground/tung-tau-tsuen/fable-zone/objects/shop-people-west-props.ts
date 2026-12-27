import * as T from 'three'
import { Parts } from './lot-1-kit'
import { finishes } from './lot-1-paint'

// Small things the people of the west shops hold: bowls, a spoon, chopsticks, a feather duster, a plastic pail.
// All are ordinary household ware of the time, built from memory and not from a record of these shops.
const lathe = (pts: [number, number][], sides = 22) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), sides)

// A rice bowl of white ware with a blue line under the rim, filled to near the top. Origin: the middle of its foot.
export function bowl(fill: string, size = 1) {
  const p = new Parts(finishes().plain, .3)
  p.add(lathe([[0, 0], [.032, 0], [.034, .012], [.05, .03], [.066, .058], [.07, .062], [.063, .056], [.04, .018], [0, .016]]), '#eeece4')
  p.add(new T.TorusGeometry(.0672, .0022, 4, 22).rotateX(Math.PI / 2).translate(0, .054, 0), '#2f4f93')
  p.add(new T.CircleGeometry(.06, 22).rotateX(-Math.PI / 2).translate(0, .05, 0), fill)
  const mesh = p.mesh('bowl')
  mesh.scale.setScalar(size)
  return mesh
}

// A china soup spoon: a deep flat-bottomed bowl with a thick wall, and a short handle that rises from its back
// and is hollowed along its top. Bowl end at the origin, the handle running back along +z and up.
export function spoon() {
  const p = new Parts(finishes().plain, .3), white = '#f0eee6'
  // The bowl is turned as a round dish and then drawn long, and its back is raised into the handle's root.
  const dish = lathe([[0, -.011], [.011, -.011], [.0165, -.008], [.02, 0], [.0215, .002], [.019, .001], [.015, -.006], [.01, -.0085], [0, -.0085]], 14)
  const at = dish.getAttribute('position')
  for (let i = 0; i < at.count; i++) { const z = at.getZ(i) * 1.45; at.setXYZ(i, at.getX(i) * (1 - .18 * Math.max(0, -z / .03)), at.getY(i) + Math.max(0, z - .012) * .35, z) }
  dish.computeVertexNormals()
  p.add(dish, white)
  // What is left in it.
  p.add(new T.CircleGeometry(.0135, 12).rotateX(-Math.PI / 2).scale(1, 1, 1.4).translate(0, -.004, -.002), '#e9e2cc')
  // The handle: a channel of three faces bent up in four steps, wider at its end.
  const steps = 6, line = (t: number): [number, number] => [.026 + t * .092, .004 + t * .03 + Math.sin(t * Math.PI) * .008]
  for (let k = 0; k < steps; k++) {
    const [z0, y0] = line(k / steps), [z1, y1] = line((k + 1) / steps), long = Math.hypot(z1 - z0, y1 - y0), wide = .011 + .004 * k / steps
    const tilt = -Math.atan2(y1 - y0, z1 - z0)
    for (const [x, turn, w] of [[0, 0, wide * .6], [-wide * .42, .7, wide * .45], [wide * .42, -.7, wide * .45]]) {
      const face = new T.BoxGeometry(w, .003, long * 1.08).rotateZ(turn).translate(x, Math.abs(x) * .5, 0).rotateX(tilt).translate(0, (y0 + y1) / 2, (z0 + z1) / 2)
      p.add(face, white)
    }
  }
  return p.mesh('spoon')
}

// A feather duster: a cane with cock feathers bound round its far two thirds in overlapping whorls, each feather
// a thin curved blade that springs out and droops at its tip, rust brown shading to black. Origin: the hand end;
// it points along +y.
export function duster() {
  const p = new Parts(finishes().plain, .3)
  p.rod([0, -.06, 0], [0, .52, 0], .006, '#b89a5a', 6)
  const tones = ['#5a3a22', '#7a4a26', '#3a2a1c', '#8a5a2c', '#2a2018']
  let n = 0
  for (let ring = 0; ring < 13; ring++) {
    const y = .18 + ring * .026, count = 8, long = .1 + (ring % 3) * .012
    for (let k = 0; k < count; k++, n++) {
      const a = k / count * Math.PI * 2 + ring * .5, lift = .62 + ((n * 7) % 5) * .05
      // One feather, made lying along +y from the cane: a pointed leaf two faces thick, bowed outward and down.
      const leaf = new T.SphereGeometry(1, 5, 6).scale(.013, long / 2, .0025).translate(0, long / 2, 0), at = leaf.getAttribute('position')
      for (let i = 0; i < at.count; i++) { const t = at.getY(i) / long; at.setZ(i, at.getZ(i) + t * t * .03); at.setX(i, at.getX(i) * (1 - .5 * t * t)) }
      leaf.computeVertexNormals()
      p.add(leaf.rotateX(lift).rotateY(a).translate(Math.sin(a) * .006, y, Math.cos(a) * .006), tones[n % 5])
    }
  }
  // The red thread that binds the quills, and a loop to hang it by.
  p.add(new T.CylinderGeometry(.009, .009, .03, 8).translate(0, .175, 0), '#b3261e')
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

// The stock porter figure has an open throat: between his collar and his vest one sees through him. This is
// the vest's neckband, a shallow white dish that closes the gap. It sits on the neck bone (face toward -z).
export function neckband() {
  const p = new Parts(finishes().plain, .2)
  p.add(new T.SphereGeometry(.069, 14, 8).scale(1, .42, .92), '#e4e1d8')
  return p.mesh('neckband')
}
