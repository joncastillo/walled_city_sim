import * as T from 'three'
import { hungBags } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(hungBags(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.3, -.1, 1.1)
  camera.lookAt(0, -.2, 0)
  return () => {}
}
