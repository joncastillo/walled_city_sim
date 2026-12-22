import * as T from 'three'
import { rod, wire, paint } from '../../../engine/objects'

// A furled umbrella hung by its crook. The origin is the nail it hangs on.
// Several hung close along one batten, leaning every way, as in the drawing. Origin at the middle of the batten.
export function umbrellaRow(count = 5) {
  const g = new T.Group(), span = count * .09
  const batten = new T.Mesh(new T.BoxGeometry(span, .04, .03), paint('#5a3c24'))
  batten.position.set(0, -.02, -.04)
  g.add(batten)
  const colors = ['#23252b', '#7a2a30', '#2c3f5a', '#23252b', '#56503a']
  for (let i = 0; i < count; i++) {
    const one = umbrella(colors[i % colors.length], .67 + (i * 37 % 5) * .041, i)
    one.position.set(-span / 2 + .045 + i * .09, 0, (i % 2) * .04)
    // Splayed, the points further apart than the crooks.
    one.rotation.z = (i - (count - 1) / 2) * .15 + ((i * 53 % 7) - 3) * .02
    g.add(one)
  }
  return g
}

export function umbrella(color = '#23252b', length = .78, variant = 0) {
  const g = new T.Group(), cane = ['#6a4320', '#2e2922', '#94643f', '#383834'][variant % 4], steel = '#77766e'
  wire(g, [[.055, -.09, 0], [.055, -.03, 0], [.028, .004, 0], [0, -.03, 0], [0, -.1, 0]], .011, cane)
  const radius = .036 + (variant * 7 % 5) * .0023
  const furl = new T.CylinderGeometry(radius, .008, length * .7, 32, 16), at = furl.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), y = at.getY(i)
    const angle = Math.atan2(z, x), drop = .5 - y / (length * .7)
    const fold = 1 + .22 * Math.sin(angle * 8 + y * (5 + variant))
    const edge = .018 * Math.cos(angle * 8) * Math.max(0, 1 - drop * 7)
    at.setXYZ(i, x * fold, y + edge, z * fold)
  }
  furl.computeVertexNormals()
  const cloth = new T.Mesh(furl, paint(color))
  cloth.position.y = -.14 - length * .35
  g.add(cloth)
  rod(g, [0, -.14, 0], [0, -.1, 0], .006, steel, 6)
  rod(g, [0, -.14 - length * .7, 0], [0, -length, 0], .005, steel, 6)
  const strap = -.14 - length * .175
  const band = ['#29272a', '#b89478', '#273947'][variant % 3]
  rod(g, [0,strap-.009,0], [0,strap+.009,0], radius*.93, band, 12)
  rod(g, [0,strap,radius*.92], [0,strap,radius*.97], .005, '#c4a268', 8)
  rod(g, [0,-length,0], [0,-length+.028,0], .007, '#302d28', 8)
  return g
}
