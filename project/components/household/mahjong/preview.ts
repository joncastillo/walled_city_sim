import * as T from 'three'
import { mahjongTable } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(mahjongTable(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(1.3, 1.7, 1.5)
  camera.lookAt(0, .5, 0)
  return () => {}
}
