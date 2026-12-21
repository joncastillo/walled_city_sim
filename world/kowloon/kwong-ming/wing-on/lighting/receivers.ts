import * as T from 'three'
import { floors, floorY, openFlat, top } from '../plan'

// A non-owning view. Keep the original transforms and object order for the UV packer.
export function surfaces(building: T.Group, floor: number) {
  const group = new T.Group()
  const low = floorY(floor) - .2, high = floorY(floor + 1) - .2
  // Existing atlases use only the direct structural boxes, in insertion order.
  if (floor >= 1 && floor <= 6) {
    group.children = building.children.filter(o =>
      ['wing-walls', 'wing-stair', 'wing-kitchen', 'wing-toilet'].includes(o.userData.doc) &&
      (o as T.Mesh).geometry?.type === 'BoxGeometry' &&
      o.position.y >= low && o.position.y < high)
    return group
  }

  // Locked rooms substitute different furniture in recovery mode. Keep those
  // pieces as occluders so both versions share one stable receiver layout.
  const optional = new Set(floors[floor]?.flatMap((kind, bay) =>
    floor === top - 1 || openFlat(floor, bay) ? [] : ['wing-flat-' + kind]))
  function visit(o: T.Object3D) {
    if (o.userData.live || o.userData.liveLight || o.userData.excludeFromBake || o instanceof T.SkinnedMesh) return
    if (o instanceof T.Mesh && (o.geometry.type === 'BoxGeometry' || o.userData.bakeQuads)) {
      const y = o.matrixWorld.elements[13], m = o.material
      if (y >= low && y < high && !Array.isArray(m) && !m.transparent && !m.alphaTest && !m.isMeshBasicMaterial)
        group.children.push(o)
    }
    o.children.forEach(visit)
  }
  for (const part of building.children) {
    if (part.userData.doc !== 'pipe' && !optional.has(part.userData.doc)) visit(part)
  }
  return group
}
