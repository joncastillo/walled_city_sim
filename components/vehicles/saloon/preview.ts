import * as T from 'three'
import { saloon } from './index'

// /?preview=saloon shows the car on grey asphalt. &kind=hatch, &color=hex without the hash, &angle and &far set
// the view; &spin turns it.
export function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  const q = new URLSearchParams(location.search), hatch = q.get('kind') === 'hatch'
  const car = saloon('#' + (q.get('color') ?? (hatch ? '2f3f58' : 'b9b29c')), hatch)
  scene.background = new T.Color('#8d979c')
  scene.add(new T.HemisphereLight('#e8eef2', '#6a655c', 2.2))
  const sun = new T.DirectionalLight('#fff3da', 1.8)
  sun.position.set(3, 6, 4)
  scene.add(sun)
  const ground = new T.Mesh(new T.PlaneGeometry(30, 30), new T.MeshStandardMaterial({ color: '#55534e', roughness: .95 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -.002
  scene.add(ground, car)
  const angle = Number(q.get('angle') ?? 40) * Math.PI / 180, far = Number(q.get('far') ?? 5), high = Number(q.get('high') ?? 1.6)
  const look = new T.Vector3(Number(q.get('lx') ?? 0), Number(q.get('ly') ?? .65), Number(q.get('lz') ?? 0))
  camera.position.set(look.x + Math.cos(angle) * far, high, look.z + Math.sin(angle) * far)
  camera.fov = 38
  camera.updateProjectionMatrix()
  camera.lookAt(look)
  return (_time: number, dt: number) => { if (q.has('spin')) car.rotation.y += dt * .2 }
}
