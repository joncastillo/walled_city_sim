import * as T from 'three'
import { rod, wire, type XYZ } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { chipped, plain } from '../worn-kit'
import { canopy, girth } from './canopy'

// Several hung close along one batten, leaning every way, as in the drawing. Origin at the middle of the batten,
// with the wall 7 cm behind it.
export function umbrellaRow(count = 5) {
  const g = new T.Group(), span = count * .09
  const batten = new T.Mesh(new T.BoxGeometry(span, .04, .03), plain('#4e331f', .65))
  batten.position.set(0, -.02, -.04)
  g.add(batten)
  const colors = ['#41444f', '#8e3138', '#3b5578', '#43454a', '#6e6648']
  for (let i = 0; i < count; i++) {
    const one = umbrella(colors[i % colors.length], .67 + (i * 37 % 5) * .041, i)
    one.position.set(-span / 2 + .045 + i * .09, 0, (i % 2) * .04)
    // Splayed, the points further apart than the crooks.
    one.rotation.z = (i - (count - 1) / 2) * .15 + ((i * 53 % 7) - 3) * .02
    g.add(one)
  }
  const shade = contactShadow(span * 2, .8)
  shade.rotation.x = 0
  shade.position.set(.02, -.4, -.068)
  g.add(shade)
  return g
}

// A furled umbrella hung by its crook. The origin is the nail it hangs on.
export function umbrella(color = '#2e3038', length = .78, variant = 0) {
  const g = new T.Group(), steel = chipped('#8a877c'), tip = plain('#24211d', .45)
  const handle = plain(['#8a5a2a', '#2e2620', '#a8764a', '#46403a'][variant % 4], .28)
  const crook: XYZ[] = [[.056, -.082, 0], [.056, -.038, 0], [.047, -.008, 0], [.028, .005, 0], [.009, -.008, 0], [0, -.04, 0], [0, -.112, 0]]
  wire(g, crook, .0115, handle)
  const end = new T.Mesh(new T.SphereGeometry(.0118, 14, 10), handle)
  end.position.set(...crook[0])
  g.add(end)
  // The collar where the handle takes the shaft.
  rod(g, [0, -.128, 0], [0, -.108, 0], .0125, plain('#b39a5c', .3, .8), 16)
  const top = -.142, long = length * .7
  rod(g, [0, top - long, 0], [0, -.125, 0], .0052, steel, 8)
  const { mesh, size } = canopy(color, long, variant)
  mesh.position.y = top
  g.add(mesh)
  // The eight rib tips stand just past the edge of the cloth.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, r = girth(0) * size * .9
    rod(g, [Math.cos(a) * r, top - .016, Math.sin(a) * r], [Math.cos(a) * r * 1.16, top + .012, Math.sin(a) * r * 1.16], .0022, steel, 5)
    const bead = new T.Mesh(new T.SphereGeometry(.0034, 8, 6), tip)
    bead.position.set(Math.cos(a) * r * 1.16, top + .012, Math.sin(a) * r * 1.16)
    g.add(bead)
  }
  // The strap wound round to hold it shut, buttoned at the front.
  const strap = top - long * .3, round = girth(.3) * size * 1.17
  const band = new T.Mesh(new T.CylinderGeometry(round, round * .95, .018, 32, 1, true), plain(['#2a282b', '#a8876a', '#283a4a'][variant % 3], .7))
  band.material.side = T.DoubleSide
  band.position.y = strap
  g.add(band)
  rod(g, [0, strap, round], [0, strap, round + .005], .0065, plain('#c4a268', .3, .7), 14)
  rod(g, [0, -length + .03, 0], [0, top - long + .004, 0], .0085, steel, 10)
  rod(g, [0, -length, 0], [0, -length + .03, 0], .0062, tip, 10)
  return g
}
