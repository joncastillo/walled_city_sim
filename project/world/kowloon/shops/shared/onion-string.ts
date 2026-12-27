import * as T from 'three'
import { random, rod, wire } from '../../../../../engine/objects'

// A plait of onions hung by its dry tops from the end post of the rack.
export function onionString(g: T.Group, x: number, y: number, z: number) {
  const r = random(653)
  const skins = ['#b8702e', '#c4884a', '#9a5a24', '#a8743a'].map(color => new T.MeshPhongMaterial({ color, shininess: 28 }))
  const bulb = new T.LatheGeometry([[0, -.036], [.022, -.03], [.038, -.008], [.035, .016], [.018, .03], [.005, .042], [0, .044]].map(([a, b]) => new T.Vector2(a, b)), 16)
  rod(g, [x, y, z + .03], [x, y, z - .012], .005, '#3a342c', 8)
  wire(g, [[x, y, z - .008], [x, y - .1, z - .02], [x + .006, y - .2, z - .026], [x - .004, y - .3, z - .026]], .007, '#c3a86a')
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, oy = y - .07 - i * .03
    const onion = new T.Mesh(bulb, skins[i % 4])
    onion.position.set(x + side * (.026 + r() * .008), oy - (i === 8 ? .03 : 0), z - .032 - r() * .014)
    onion.rotation.set((r() - .5) * .5, r() * 3, side * (.9 + r() * .4))
    onion.scale.setScalar(.86 + r() * .24)
    g.add(onion)
    wire(g, [[x, oy + .03, z - .02], [onion.position.x - side * .02, oy + .012, onion.position.z]], .0032, '#b09458')
  }
}
