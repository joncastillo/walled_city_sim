import * as T from 'three'
import { wallFan } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(wallFan(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(0.28, 0, 0.96)
  camera.lookAt(0, 0.08, 0.2)
  return () => {}
}
