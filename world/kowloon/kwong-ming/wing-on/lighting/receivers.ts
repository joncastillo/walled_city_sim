import * as T from 'three'
import { floorY } from '../plan'

// A non-owning view. Keep the original transforms and object order for the UV packer.
export function surfaces(building: T.Group, floor: number) {
  const group = new T.Group()
  group.children = building.children.filter(o =>
    ['wing-walls', 'wing-stair', 'wing-kitchen', 'wing-toilet'].includes(o.userData.doc) &&
    (o as T.Mesh).geometry?.type === 'BoxGeometry' &&
    o.position.y >= floorY(floor) - .2 && o.position.y < floorY(floor + 1) - .2)
  return group
}
