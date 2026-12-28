import { reflectThrough } from '../../../../../engine/batch-visibility'
import { storeLikeScreen } from '../../../../../engine/reflection-format'
import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { tier } from '../../../../../engine/quality'
import { layout } from './layout'
import { salonProbe } from './indirect'
import { mirrorWear } from './mirror-wear'

export function salonMirror(x: number, z: number, mobile: boolean) {
  const width = 3.15, height = .98, reach = 8
  // Supersample the reflected view on High even when the canvas is below 4K.
  if (mobile) {
    // A second full render of the scene per frame is too much for a phone. Use a dull silvered pane instead.
    const pane = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ color: '#c4ccc6', roughness: .1, metalness: 1, envMap: salonProbe() ?? null, envMapIntensity: 2.4,
      // Never let the glass fall to black where the probe is dim.
      emissive: '#1e1c16' }))
    pane.layers.set(1)
    pane.rotation.y = Math.PI / 2
    pane.position.set(x - layout.depth + 0.063, 1.43, z)
    pane.add(mirrorWear(width, height))
    return tag(pane, 'shop-salon-mirror')
  }
  const high = !mobile && tier === 'high'
  const limit = mobile ? 1024 : high ? 4096 : 2048
  const glass = new Reflector(new T.PlaneGeometry(width, height), {
    color: new T.Color(.6, .61, .59),
    textureWidth: 1,
    textureHeight: 1,
    multisample: high ? 2 : 0,
    clipBias: 0.001,
  })
  // Export the same pane so native clients can reflect it with their own renderer.
  const material = glass.material as T.ShaderMaterial
  material.userData.chunkMirror = true
  reflectThrough(glass)
  storeLikeScreen(glass)
  const target = glass.getRenderTarget()
  if (mobile) target.texture.type = T.UnsignedByteType
  const size = new T.Vector2()
  const reflect = glass.onBeforeRender.bind(glass)
  glass.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    // The salon is seen through a side door and from the lane, so reflect whenever the viewer is in front of the
    // glass and near enough to make it out. In the pane's own frame, so a turned salon still works.
    const eye = glass.parent!.worldToLocal(camera.getWorldPosition(new T.Vector3()))
    material.colorWrite = eye.x > glass.position.x && eye.distanceTo(glass.position) < reach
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
  glass.add(mirrorWear(width, height))
  return tag(glass, 'shop-salon-mirror')
}
