import * as T from 'three'
import { ceilingFan } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(ceilingFan(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(1.1, -.2, 1.3)
  camera.lookAt(0, -.25, 0)
  return () => {}
}
