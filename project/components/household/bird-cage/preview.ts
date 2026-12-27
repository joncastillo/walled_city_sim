import * as T from 'three'
import { birdCage } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(birdCage(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.5, -.2, .8)
  camera.lookAt(0, -.35, 0)
  return () => {}
}
