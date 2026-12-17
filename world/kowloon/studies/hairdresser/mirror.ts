import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { layout } from './layout'

export function salonMirror(x: number, z: number, mobile: boolean) {
  const glass = new Reflector(new T.PlaneGeometry(3.15, 0.98), {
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
    const distance = camera.position.distanceTo(glass.position)
    material.colorWrite = distance <= 7 && camera.position.x > glass.position.x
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
