import * as T from 'three'
import { umbrella } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(umbrella(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.3, -.3, 1.4)
  camera.lookAt(0, -.4, 0)
  return () => {}
}
