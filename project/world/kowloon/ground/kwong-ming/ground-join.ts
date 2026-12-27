import * as T from 'three'
import { docOf } from '../../../../../engine/tag'

// The junction slabs at both ends of the lane wear the lane's own wet paving, mapped from world position,
// so grain, repairs, puddles and baked light run across the joint without a straight seam.
export function joinGround(shell: T.Object3D, pavement: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>, south: number) {
  shell.updateMatrixWorld(true)
  const at = new T.Vector3()
  shell.traverse(o => {
    if (!(o instanceof T.Mesh) || !['lane-arrival-floor', 'lane-side-floor'].includes(docOf(o) ?? '')) return
    const position = o.geometry.attributes.position, uv = new Float32Array(position.count * 2), light = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      at.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
      // The same mappings as paving() and pavementLight().
      uv.set([(at.x + 1.5) / 3, (south - at.z) / 3], i * 2)
      light.set([.5 + at.x / 3, .5 - at.z / 14], i * 2)
    }
    o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    o.geometry.setAttribute('uv1', new T.BufferAttribute(light, 2))
    o.material = pavement.material
    o.receiveShadow = true
  })
}
