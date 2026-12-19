import * as T from 'three'
import { northBlock } from './build'
import { loadRubbish } from '../../../components/props/rubbish'
import { loadPainted } from '../../../materials/painted'

// ?preview=block&view=top|road|mouth|alley|alley2|cross
const views: Record<string, [number, number, number, number, number, number]> = {
  top: [8, 120, 40, 8, 0, 40],
  road: [-8, 1.7, -9, 4, 3, 2],
  mouth: [0, 1.65, -3, 0.4, 1.7, 16],
  alley: [0.5, 1.65, 14, 2, 1.6, 40],
  alley2: [8, 1.65, 28, 6, 1.5, 55],
  cross: [14, 1.65, 33, 30, 1.6, 30],
}

export async function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  await Promise.all([loadRubbish(), loadPainted()])
  scene.background = new T.Color('#8f9aa3')
  scene.fog = new T.Fog('#8f9aa3', 30, 140)
  scene.add(northBlock(), new T.HemisphereLight('#a9b6c4', '#3b3832', 1.5))
  const sun = new T.DirectionalLight('#ffe8c4', 1.1)
  sun.position.set(-30, 60, 20)
  scene.add(sun)
  for (const [x, z] of [[1, 12], [6, 30], [10, 44], [3, 62]]) {
    const lamp = new T.PointLight('#cfe8d8', 14, 9, 1.6)
    lamp.position.set(x, 2.5, z)
    scene.add(lamp)
  }
  const params = new URLSearchParams(location.search)
  camera.far = 400
  camera.updateProjectionMatrix()
  if (params.get('walk')) return (await import('./walk')).walk(scene, camera, canvas)
  const name = params.get('view') || 'mouth'
  const v = views[name] || views.mouth
  camera.position.set(v[0], v[1], v[2])
  camera.lookAt(v[3], v[4], v[5])
  return () => {}
}
