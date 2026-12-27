import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { pipe } from './index'
import { light } from '../../../../engine/objects'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  scene.background = new T.Color('#222d30')
  const sample = pipe()
  sample.position.z = -2
  scene.add(sample, new T.HemisphereLight(0xffffff, 0x454544, 1.4))
  light(scene, [1, 2, 0], '#ffddb2', 12, 8)
  camera.position.set(3, 0.7, 1)
  const orbit = new OrbitControls(camera, canvas)
  orbit.update()
  return () => orbit.update()
}
