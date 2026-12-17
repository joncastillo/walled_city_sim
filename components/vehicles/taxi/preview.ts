import * as T from 'three'
import { taxi } from './index'

export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  const vehicle = taxi()
  scene.background = new T.Color('#56626a')
  scene.add(new T.HemisphereLight('#faf5ee', '#827f78', 2.6))
  const key = new T.DirectionalLight('#fff5dc', 2)
  key.position.set(5, 5, 2)
  scene.add(key)
  scene.add(vehicle)
  camera.position.set(3.6, 2.5, 4.3)
  camera.lookAt(0, 0.6, 0)
  return (_time: number, dt: number) => {
    vehicle.rotation.y += dt * 0.08
  }
}
