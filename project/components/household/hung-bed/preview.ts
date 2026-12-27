import * as T from 'three'
import { hungBed } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(hungBed('#6a4a2c'), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(1.6, .8, 1.8)
  camera.lookAt(0, .2, 0)
  return () => {}
}
