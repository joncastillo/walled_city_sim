import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { tier } from '../../../../engine/quality'
import { layout } from './layout'

export function salonMirror(x: number, z: number, mobile: boolean) {
  const width = 3.15, height = .98
  // Supersample the reflected view on High even when the canvas is below 4K.
  if (mobile) {
    // A second full render of the scene per frame is too much for a phone. Use a dull silvered pane instead.
    const pane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ color: '#5d6662', roughness: .22, metalness: .85 }))
    pane.layers.set(1)
    pane.rotation.y = Math.PI / 2
    pane.position.set(x - layout.depth + 0.063, 1.43, z)
    return pane
  }
  const high = !mobile && tier === 'high'
  const limit = mobile ? 1024 : high ? 4096 : 2048
  const glass = new Reflector(new T.PlaneGeometry(width, height), {
    color: new T.Color(.48, .49, .48),
    textureWidth: 1,
    textureHeight: 1,
    multisample: high ? 2 : 0,
    clipBias: 0.001,
  })
  const target = glass.getRenderTarget()
  if (mobile) target.texture.type = T.UnsignedByteType
  const size = new T.Vector2()
  const reflect = glass.onBeforeRender.bind(glass)
  glass.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    // Project the entire pane onto the front wall. Keep reflections alive
    // through the doorway until even the nearest edge is hidden.
    const eye = camera.position
    const dx = eye.x - glass.position.x
    const t = dx > 0 ? Math.min(1, (x - glass.position.x) / dx) : 0
    const halfHeight = (1 - t) * height / 2
    const centre = glass.position.y + (eye.y - glass.position.y) * t
    material.colorWrite = dx > 0 &&
      Math.abs(eye.z - z) * t <= layout.width / 2 + (1 - t) * width / 2 &&
      centre + halfHeight >= 0 && centre - halfHeight <= layout.ceiling
    material.depthWrite = material.colorWrite
    if (!material.colorWrite) return
    renderer.getDrawingBufferSize(size)
    const scale = Math.min(high ? 1.5 : 1, limit / Math.max(size.x, size.y))
    target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
    reflect(renderer, scene, camera, geometry, material, group)
  }
  glass.layers.set(1)
  glass.rotation.y = Math.PI / 2
  glass.position.set(x - layout.depth + 0.063, 1.43, z)
  return glass
}
