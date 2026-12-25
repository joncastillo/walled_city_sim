// Where the things at a tiled wash room's shower hang (components/plumbing/shower-things), against the modelled riser
// (tools-project/blender/b1/wc.py) on the east wall. All inferred.
import * as T from 'three'
import { hungFlannel, soapNet, soapRun, splashRing } from '../../../../components/plumbing/shower-things'

export function dressShower(parent: T.Object3D, t: { east: number, south: number }, floor: number, seed: number) {
  const g = new T.Group()
  // The tiled face, the riser and the shower's line along the wall, as the Blender part has them.
  const face = t.east - .054, riser = t.east - .085, along = t.south - .42
  const put = (part: T.Object3D, x: number, y: number, z: number, turn = 0) => {
    part.position.set(x, y, z)
    part.rotation.y = turn
    g.add(part)
  }
  // Local +Z faces into the room, west.
  const west = -Math.PI / 2
  // Tied just above the lower pipe strap, over the red wheel and clear of the soap tray.
  put(soapNet(.0145, seed), riser, floor + 1.36, along, west)
  put(hungFlannel(seed), face, floor + 1.52, along + .21, west)
  // Under the wire soap tray.
  put(soapRun(), face - .0015, floor + 1.195, along - .17, west)
  // Under the rose, on the raised floor.
  put(splashRing(.17), t.east - .25, floor + .0513, along)
  // Added after the floor's light is baked, so lit live.
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
