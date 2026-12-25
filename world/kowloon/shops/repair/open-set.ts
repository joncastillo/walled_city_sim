import * as T from 'three'
import { openedSet } from '../../../../components/household/crt/opened'
import { removedBack } from '../../../../components/household/crt/removed-back'
import { newspaper } from '../../../../components/props/newspaper'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, rod, wire } from '../../../../engine/objects'

// The set on the bench with its back off: newspaper under it, the back beside it, four screws in a tin lid,
// and the soldering iron on its spring stand with a reel of solder and a damp sponge. Stall frame.
export function openSet(g: T.Group) {
  const metal = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  const put = (piece: T.Group, x: number, y: number, z: number, yaw: number) => {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
    return piece
  }
  put(newspaper(), 3.36, .846, -4.9, .06)
  const set = put(openedSet(), 3.3, .852, -5.02, -.3)
  const shade = contactShadow(.6, .4, .0005)
  set.add(shade)
  put(removedBack(), 3.82, .847, -5.025, -.22).scale.set(.94, 1, .84)

  // Screws saved in the lid of a tin.
  rod(g, [3.6, .848, -4.73], [3.6, .851, -4.73], .034, '#8e7f5a', 24)
  const lip = new T.Mesh(new T.TorusGeometry(.034, .002, 6, 28).rotateX(Math.PI / 2), metal)
  lip.position.set(3.6, .854, -4.73)
  g.add(lip)
  for (const [dx, dz, a] of [[-.012, -.006, .4], [.008, .01, 2.1], [.014, -.012, 4], [-.006, .014, 5.2]]) {
    const x = 3.6 + dx, z = -4.73 + dz, ex = x + Math.cos(a) * .016, ez = z + Math.sin(a) * .016
    rod(g, [x, .854, z], [ex, .854, ez], .0016, metal, 6)
    rod(g, [x, .854, z], [x - Math.cos(a) * .003, .854, z - Math.sin(a) * .003], .0036, metal, 8)
  }

  // Coiled spring stand, the iron laid through it and its cloth lead trailing back.
  for (let i = 0; i < 11; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.019 - i * .0004, .0022, 5, 18), metal)
    ring.rotation.y = Math.PI / 2
    ring.position.set(3.0 + i * .01, .878, -4.73)
    g.add(ring)
  }
  box(g, [3.05, .852, -4.73], [.13, .008, .058], '#3a3630')
  for (const x of [3.01, 3.09]) box(g, [x, .86, -4.73], [.006, .016, .03], '#55524a')
  rod(g, [2.985, .876, -4.73], [3.02, .877, -4.73], .0022, '#6a5a48', 8)
  rod(g, [3.02, .877, -4.73], [3.13, .879, -4.73], .0055, metal, 12)
  rod(g, [3.13, .879, -4.73], [3.15, .88, -4.73], .012, '#1c1a16', 16)
  rod(g, [3.15, .88, -4.73], [3.24, .881, -4.727], .0145, '#7a2a1c', 16)
  wire(g, [[3.24, .881, -4.727], [3.3, .856, -4.7], [3.26, .854, -4.66], [3.4, .853, -4.65], [3.52, .853, -4.68]], .0036, '#181614')
  // Sponge in its tray and the solder reel with a length drawn off.
  box(g, [2.93, .851, -4.72], [.07, .008, .052], '#44453e')
  box(g, [2.93, .861, -4.72], [.056, .012, .04], '#b79a3e')
  box(g, [2.938, .8675, -4.722], [.018, .001, .012], '#4a3a1c')
  for (const y of [.849, .878]) rod(g, [2.99, y, -4.67], [2.99, y + .004, -4.67], .026, '#2c4a5a', 24)
  rod(g, [2.99, .852, -4.67], [2.99, .879, -4.67], .02, metal, 24)
  wire(g, [[3.01, .866, -4.67], [3.05, .855, -4.655], [3.09, .85, -4.668], [3.12, .851, -4.69]], .0011, metal)
}
