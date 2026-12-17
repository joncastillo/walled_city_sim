import * as T from 'three'
import { notice } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#262925')
  scene.add(new T.HemisphereLight('#fbf6ee', '#706e69', 2.8))
  scene.add(notice())
  camera.position.z = 0.96
  return () => {}
}
