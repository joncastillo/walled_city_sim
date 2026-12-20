import * as T from 'three'
import { sewingMachine } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(sewingMachine(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.9, 1.2, 1.3)
  camera.lookAt(0, .6, 0)
  return () => {}
}
