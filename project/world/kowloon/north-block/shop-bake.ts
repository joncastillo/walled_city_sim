// Build in model space, before the north block turns the shop to face the lane.
// Preserve the exact traversal order of the surfaces used by applySurfaceBake.
import * as T from 'three'
import { unwrapBoxes } from '../../../../engine/lighting/surface-bake'
import { mergeStatic } from '../../../../engine/static-batch'

export function shopScene(source: T.Group, size: number) {
  source.updateMatrixWorld(true)
  const room = new T.Group()
  const { meshes } = unwrapBoxes(source, size)
  const targets = new Set(meshes)
  const shadows: T.BufferGeometry[] = []
  const extent = new T.Vector3()
  source.traverseVisible(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.SkinnedMesh || Array.isArray(o.material)) return
    const finish = o.material
    if (finish.transparent || finish.alphaTest || o.userData.excludeFromBake) return
    const lamp = finish.userData.lamp
    if (targets.has(o) || lamp) {
      const copy = new T.Mesh(o.geometry, lamp ? new T.MeshBasicMaterial() : finish)
      copy.applyMatrix4(o.matrixWorld)
      room.add(copy)
      return
    }
    // Thousands of grocery packets and machine parts share one matte
    // occluder mesh. Skip tiny labels, dust and decals.
    const bounds = new T.Box3().setFromObject(o)
    bounds.getSize(extent)
    if (extent.length() < .085 || Math.min(...extent.toArray()) < .003) return
    const geo = o.geometry.attributes.position.count > 320 && extent.length() < .4
      ? new T.BoxGeometry(...extent.toArray()).translate(...bounds.getCenter(new T.Vector3()).toArray())
      : o.geometry.clone().applyMatrix4(o.matrixWorld)
    for (const key of Object.keys(geo.attributes)) if (key !== 'position') geo.deleteAttribute(key)
    shadows.push(geo)
  })
  if (shadows.length) room.add(new T.Mesh(mergeStatic(shadows), new T.MeshStandardMaterial({ color: '#918677' })))
  return room
}
