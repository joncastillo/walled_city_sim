import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { steelDoor } from '../../../../../components/architecture/steel-door'
import { painted } from '../../../../../materials/painted'

// Doorways in the passage walls. The wall face is the plane at x, with `side` -1 on the left and 1 on the right.

// A welded sheet door in an angle iron frame, over a worn concrete sill.
export function passageDoor(g: T.Object3D, x: number, z: number, side: number, width: number, seed: number) {
  const leaf = steelDoor(width - .02, 2, seed % 2 ? 'teal' : 'gate', ['#ffffff', '#b9b2a2', '#c8a898'][(seed + (side + 1)) % 3])
  leaf.position.set(x - side * .02, .012, z)
  leaf.rotation.y = -side * Math.PI / 2
  g.add(leaf)
  const frame = painted('iron', '#c9c1b4', .5)
  for (const edge of [-1, 1]) {
    box(g, [x - side * .05, 1.035, z + edge * (width / 2 + .022)], [.09, 2.07, .044], frame)
    // Rawl bolt heads where the frame is fixed to the render.
    for (const y of [.3, 1.05, 1.8]) rod(g, [x - side * .095, y, z + edge * (width / 2 + .022)], [x - side * .104, y, z + edge * (width / 2 + .022)], .009, frame, 6)
  }
  box(g, [x - side * .05, 2.092, z], [.092, .046, width + .09], frame)
  box(g, [x - side * .07, .006, z], [.14, .012, width + .12], painted('plaster', '#8f887a', .6))
}

// A rolled shutter pulled down.
export function passageShutter(g: T.Object3D, x: number, z: number, side: number, width: number,
  skin: T.Material, guide: T.Material, iron: T.Material) {
  box(g, [x - side * .025, 1, z], [.05, 2, width], skin)
  for (const edge of [-1, 1]) box(g, [x - side * .05, 1.025, z + edge * width / 2], [.08, 2.05, .06], guide)
  rod(g, [x, .96, z + .26], [x - side * .114, .96, z + .26], .032, iron)
}
