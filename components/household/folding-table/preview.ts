import * as T from 'three'
import { foldingTable } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  scene.background = new T.Color('#cab79f')
  scene.add(foldingTable(), new T.HemisphereLight('#fff9de', '#8a8a88', 3))
  camera.position.set(.8, 1.2, 1)
  camera.lookAt(0, .5, 0)
  return () => {}
}
