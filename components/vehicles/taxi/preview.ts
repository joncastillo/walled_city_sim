import * as T from 'three'
import { taxi } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  const vehicle = taxi()
  scene.add(vehicle)
  camera.position.set(3.6, 2.5, 4.3)
  camera.lookAt(0, 0.6, 0)
  return (dt: number) => {
    vehicle.rotation.y += dt * 0.08
  }
}
