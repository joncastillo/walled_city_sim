import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { layout } from './layout'

export function salonMirror(x: number, z: number, mobile: boolean) {
  const width = 3.15, height = .98
  const glass = new Reflector(new T.PlaneGeometry(width, height), {
    color: new T.Color(.48, .49, .48),
    textureWidth: 1,
    textureHeight: 1,
    multisample: 0,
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
    const scale = Math.min(1, (mobile ? 800 : 2048) / Math.max(size.x, size.y))
    target.setSize(Math.round(size.x*scale), Math.round(size.y*scale))
    reflect(renderer, scene, camera, geometry, material, group)
  }
  glass.layers.set(1)
  glass.rotation.y = Math.PI / 2
  glass.position.set(x - layout.depth + 0.063, 1.43, z)
  return glass
}
