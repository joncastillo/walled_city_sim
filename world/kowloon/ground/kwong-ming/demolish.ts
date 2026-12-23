import * as T from 'three'
import { lot } from '../../buildings/mei-building/site'

// The lot and the strip of street front on it.
export const cleared = { west: -30, east: -.75, front: lot.east, north: lot.north, south: lot.south }

// Take away whatever of the old building and its street front still stands on the lot. Long runs that only pass
// over it, such as the lane's pipes and cables, stay.
export function demolish(shell: T.Group) {
  shell.updateMatrixWorld(true)
  const gone: T.Object3D[] = []
  const at = new T.Vector3(), size = new T.Vector3()
  shell.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const bounds = new T.Box3().setFromObject(o)
    bounds.getCenter(at)
    bounds.getSize(size)
    if (at.x > cleared.west && at.x < cleared.east && at.z > cleared.north && at.z < cleared.south &&
      size.z < 8.2 && bounds.max.y > .03) gone.push(o)
  })
  // A shop canopy that loses its slab, its first part, goes whole. Its grit and rods would hang in the air.
  for (const part of [...gone]) {
    const canopy = part.parent
    if (canopy?.userData.doc === 'lane-overhang' && canopy.children[0] === part) gone.push(canopy)
  }
  for (const part of gone) part.removeFromParent()
}
