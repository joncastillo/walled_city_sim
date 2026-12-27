import * as T from 'three'
import { cat } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(cat(1), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.4, .4, .7)
  camera.lookAt(0, .1, 0)
  return () => {}
}
