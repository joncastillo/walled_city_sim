import * as T from 'three'
import { loadTaxi, taxi } from './index'

// /?preview=taxi turns the car. ?angle=40&dist=4&height=1.4 holds it for a picture; ?car=waiting|blue shows another.
export async function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  await loadTaxi()
  const query = new URLSearchParams(location.search), car = query.get('car')
  const vehicle = taxi(car === 'blue' ? '#40586c' : undefined, car === 'waiting')
  scene.background = new T.Color('#8d979c')
  scene.add(new T.HemisphereLight('#faf5ee', '#77736b', 2.2))
  const key = new T.DirectionalLight('#fff5dc', 2)
  key.position.set(3, 5, 4)
  scene.add(key)
  const road = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: '#55534e', roughness: .9 }))
  road.rotation.x = -Math.PI / 2
  road.position.y = -.002
  scene.add(road, vehicle)
  const angle = query.get('angle'), dist = Number(query.get('dist') ?? 5.6), height = Number(query.get('height') ?? 1.6)
  const a = Number(angle ?? 40) * Math.PI / 180, aim = Number(query.get('aim') ?? 0)
  camera.fov = Number(query.get('fov') ?? 40)
  camera.updateProjectionMatrix()
  camera.position.set(aim + Math.cos(a) * dist, height, Math.sin(a) * dist)
  camera.lookAt(aim, .65, 0)
  return (_time: number, dt: number) => {
    if (angle === null) vehicle.rotation.y += dt * .08
  }
}
