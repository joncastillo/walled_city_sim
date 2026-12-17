import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { layout } from './layout'

export function salonMirror(x: number, z: number) {
  const glass = new Reflector(new T.PlaneGeometry(3.15, 0.98), {
    color: 0x837e70,
    textureWidth: 640,
    textureHeight: 384,
    multisample: 0,
    clipBias: 0.001,
  })
  glass.layers.set(1)
  glass.rotation.y = Math.PI / 2
  glass.position.set(x - layout.depth + 0.063, 1.43, z)
  return glass
}
