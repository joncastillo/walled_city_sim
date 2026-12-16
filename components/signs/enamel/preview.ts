import * as T from 'three'
import { enamel } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#1d2422')
  scene.add(enamel('\u751f\u8a18\u9eb5\u5bb6', 0.45, 1.49, '#efc677', '#8e1a10', 1.1))
  camera.position.z = 1.55
  return () => {}
}
