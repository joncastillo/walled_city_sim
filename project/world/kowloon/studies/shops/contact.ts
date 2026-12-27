// Soft contact shade under everything that stands on a shop floor, so goods and furniture do not float.
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'

let shade: T.MeshBasicMaterial | undefined
function material() {
  return shade ??= new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .6, depthWrite: false,
    map: canvasMap(64, 64, c => {
      c.filter = 'blur(6px)'
      c.fillStyle = '#000'
      c.fillRect(11, 11, 42, 42)
    }) })
}

export function floorContact(shop: T.Object3D, height = .004) {
  shop.updateMatrixWorld(true)
  const back = shop.matrixWorld.clone().invert(), found: T.Box3[] = []
  shop.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).transparent) return
    mesh.geometry.computeBoundingBox()
    const box = mesh.geometry.boundingBox!.clone().applyMatrix4(back.clone().multiply(mesh.matrixWorld))
    const size = box.getSize(new T.Vector3())
    // Stands on the floor, and is neither the floor itself, a wall nor a spill lying flat.
    if (box.min.y > -.02 && box.min.y < .05 && size.y > .03 && size.x < 1.2 && size.z < 1.2) found.push(box)
  })
  const geometry = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const marks = new T.InstancedMesh(geometry, material(), found.length), at = new T.Object3D()
  found.forEach((box, i) => {
    const size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
    at.position.set(mid.x, height + i % 7 * .00012, mid.z)
    at.scale.set(Math.max(size.x, .03) * 1.4 + .05, 1, Math.max(size.z, .03) * 1.4 + .05)
    at.updateMatrix()
    marks.setMatrixAt(i, at.matrix)
  })
  marks.raycast = () => {}
  shop.add(marks)
  return found.length
}
