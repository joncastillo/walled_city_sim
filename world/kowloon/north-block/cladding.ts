import * as T from 'three'
import { scan } from '../../../materials/scans'
import type { Shop } from './shops'

// The older rooms bring tiled piers and spandrels to the lane. Those pieces take their building's own wall finish instead,
// with their geometry moved to world space so the finish runs on unbroken from the wall beside them. Floors and inner walls
// stay tiled. Call after the holder is placed and before its meshes are merged.
export function cladFront(root: T.Group, holder: T.Object3D, s: Shop, finish: T.Material) {
  const tiles = scan('dirty_tiles').map, front: T.Mesh[] = [], box = new T.Box3()
  holder.updateWorldMatrix(true, true)
  holder.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.MeshStandardMaterial).map !== tiles) return
    box.setFromObject(mesh)
    const near = Math.min(...[box.min.x, box.max.x].flatMap(x => [box.min.z, box.max.z].map(z => (x - s.x) * s.nx + (z - s.z) * s.nz)))
    if (near < .3 && box.max.y > .1) front.push(mesh)
  })
  for (const mesh of front) {
    root.add(new T.Mesh(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), finish))
    mesh.removeFromParent()
  }
}
