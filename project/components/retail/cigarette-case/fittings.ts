import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'

// The worn aluminium trim of the case: rounded edge strips and their screws, a bead round the lit sign,
// a lip on each shelf and the lock of the front pane. Metres, in the case's own frame.
let alloy: T.Material | undefined, dull: T.Material | undefined
const head = new T.SphereGeometry(.0042, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .5)

export function caseFittings(g: T.Group, width: number, height: number, depth: number, shelves: number[]) {
  alloy ??= new T.MeshStandardMaterial({ color: '#a7a89f', roughness: .42, metalness: .75 })
  dull ??= new T.MeshStandardMaterial({ color: '#57574f', roughness: .6, metalness: .6 })
  const trim = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .45), alloy)
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  const side = width / 2 - .0112, face = depth + .001
  for (const s of [-1, 1]) trim(s * side, height / 2, face, .025, height - .002, .008)
  // The top and foot strips butt between the side ones.
  const between = side * 2 - .025
  trim(0, height - .012, face, between, .02, .0076)
  trim(0, .0106, face, between, .017, .0076)
  for (const s of [-1, 1]) for (const y of [.012, height - .205, height - .013]) {
    const screw = new T.Mesh(head, dull)
    screw.position.set(s * side, y, depth + .005)
    g.add(screw)
  }
  // The bead holding the sign card, clear above the sliding panes.
  const lit = width - .05
  for (const y of [height - .1905, height - .027]) trim(0, y, depth - .001, lit, .007, .006)
  for (const s of [-1, 1]) trim(s * (lit / 2 - .0035), height - .10875, depth - .0012, .007, .1565, .0056)
  // A turned-up lip stops the packets sliding off each shelf.
  for (const y of shelves) box(g, [0, y + .0015, depth - .0142], [width - .052, .011, .0024], alloy!)
  // A barrel lock near the foot of the front pane, with its key slot.
  const x = -.022, y = .075
  rod(g, [x, y, depth], [x, y, depth + .009], .0075, alloy, 16)
  box(g, [x, y, depth + .0096], [.0018, .007, .001], dull)
}
