import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// A soft dark patch that seats a standing thing on the ground where no shadow pass reaches. Metres; it lies flat on y 0.
// w runs along X, d along Z. The material is shared, so any number of them cost one program.
let patch: T.Material | undefined
function laid(geometry: T.PlaneGeometry, lift: number) {
  patch ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(128, 128, c => {
      // Darkest under the body, gone by the edge. A square falloff, not a disc, fits long footprints.
      c.filter = 'blur(12px)'
      c.fillStyle = 'rgba(8,7,5,.72)'
      c.fillRect(26, 26, 76, 76)
    }) })
  const mesh = new T.Mesh(geometry, patch)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = lift
  mesh.userData.contact = true
  return mesh
}
export function contactShadow(w: number, d: number, lift = .004) {
  return laid(new T.PlaneGeometry(w, d), lift)
}

// The soft edge of the picture, as a share of its width, and how much of that edge lies outside the half-dark line.
const soft = 46 / 128
export const shadeSpill = 26 / 46

// The same patch for a thing that stands close to its board, such as a case on short feet. w and d are the
// footprint, where the shade is half dark. band is the width of the soft edge and stays the same on all four
// sides however long the footprint is; shadeSpill of it lies outside the footprint. Same material as above.
export function contactShade(w: number, d: number, band = .02, lift = .004) {
  const W = w + band * 2 * shadeSpill, D = d + band * 2 * shadeSpill, b = Math.min(band, W / 2, D / 2)
  const geometry = new T.PlaneGeometry(W, D, 3, 3), at = geometry.attributes.position, uv = geometry.attributes.uv
  const xs = [-W / 2, -W / 2 + b, W / 2 - b, W / 2], ys = [D / 2, D / 2 - b, -D / 2 + b, -D / 2], us = [0, soft, 1 - soft, 1]
  // Nine patches: the corners and edges keep the picture's falloff, the middle stretches.
  for (let i = 0; i < 16; i++) {
    at.setXY(i, xs[i % 4], ys[i >> 2])
    uv.setXY(i, us[i % 4], 1 - us[i >> 2])
  }
  return laid(geometry, lift)
}
