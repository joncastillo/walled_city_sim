import * as T from 'three'
import { loadPainted } from '../../../materials/painted'
import { doubleDecker, loadDoubleDecker } from './index'

// The bus alone on a strip of road, for close pictures. ?cam=x,y,z&at=x,y,z&fov=30 places the camera.
export async function preview(scene: T.Scene, camera: T.PerspectiveCamera) {
  await loadDoubleDecker()
  const bus = doubleDecker()
  await loadPainted()
  scene.background = new T.Color('#9aa6ac')
  scene.add(new T.HemisphereLight('#eef2f4', '#6a645a', 2.2))
  const key = new T.DirectionalLight('#fff1d8', 1.8)
  key.position.set(5, 8, -4)
  scene.add(key)
  const road = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshLambertMaterial({ color: '#57544d' }))
  road.rotation.x = -Math.PI / 2
  road.position.y = -.07
  scene.add(road, bus)
  const query = new URLSearchParams(location.search)
  const triple = (name: string, fallback: number[]) => (query.get(name)?.split(',').map(Number) ?? fallback) as [number, number, number]
  camera.position.set(...triple('cam', [11, 3.2, -9]))
  camera.fov = Number(query.get('fov') ?? 40)
  camera.updateProjectionMatrix()
  camera.lookAt(...triple('at', [0, 2, 0]))
  return () => {}
}
