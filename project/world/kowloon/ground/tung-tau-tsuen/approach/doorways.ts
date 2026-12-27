import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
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

// A rolled shutter pulled down: interlocked slats in two side guides under a boxed drum.
export function passageShutter(g: T.Object3D, x: number, z: number, side: number, width: number,
  skin: T.Material, guide: T.Material, iron: T.Material) {
  box(g, [x - side * .012, 1, z], [.024, 2, width], skin)
  for (let y = .09; y < 2; y += .075) rod(g, [x - side * .024, y, z - width / 2 + .02], [x - side * .024, y, z + width / 2 - .02], .014, skin, 8)
  for (const edge of [-1, 1]) box(g, [x - side * .045, 1.025, z + edge * width / 2], [.075, 2.05, .055], guide)
  box(g, [x - side * .07, 2.15, z], [.14, .22, width + .12], iron)
  box(g, [x - side * .038, .045, z], [.04, .07, width - .02], guide)
  // Lifting handle and hasp at the foot rail.
  for (const dz of [-.06, .06]) rod(g, [x - side * .056, .05, z + dz], [x - side * .078, .05, z + dz], .006, iron, 6)
  rod(g, [x - side * .078, .05, z - .066], [x - side * .078, .05, z + .066], .007, iron, 8)
  box(g, [x - side * .064, .09, z + width * .28], [.016, .06, .05], '#8c7440')
}
