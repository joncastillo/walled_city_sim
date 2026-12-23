import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// A soft dark patch that seats a standing thing on the ground where no shadow pass reaches. Metres; it lies flat on y 0.
// w runs along X, d along Z. The material is shared, so any number of them cost one program.
let patch: T.Material | undefined
export function contactShadow(w: number, d: number, lift = .004) {
  patch ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(128, 128, c => {
      // Darkest under the body, gone by the edge. A square falloff, not a disc, fits long footprints.
      c.filter = 'blur(12px)'
      c.fillStyle = 'rgba(8,7,5,.72)'
      c.fillRect(26, 26, 76, 76)
    }) })
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), patch)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = lift
  mesh.userData.contact = true
  return mesh
}
