import * as T from 'three'
import { northBlock } from './build'
import { alleyBMetres, crossLane, fromPlan, type Plan } from './plan'
import { loadRubbish } from '../../../components/props/rubbish'
import { loadPainted } from '../../../materials/painted'
import { loadCrowd, loadPeople } from '../../../components/characters/people'
import { shops } from './shops'
import { loadCushions } from '../studies/hairdresser/cushions'
import { loadSalonLight, loadSurfaceLight } from '../studies/hairdresser/indirect'

// ?preview=block&view=top|road|mouth|alley|alley2|cross
// Camera spots come from the traced alley, so they stay inside it when the trace is refitted.
function views(): Record<string, [number, number, number, number, number, number]> {
  const a = alleyBMetres, c = crossLane.map(fromPlan), at = (k: number) => a[Math.min(k, a.length - 1)]
  const spot = (from: Plan, to: Plan, y = 1.65): [number, number, number, number, number, number] => [from[0], y, from[1], to[0], y - .05, to[1]]
  return {
    top: [8, 120, 40, 8, 0, 40],
    road: [-8, 1.7, -9, 4, 3, 2],
    mouth: [at(0)[0], 1.65, -3.5, at(4)[0], 1.7, at(4)[1]],
    alley: spot(at(4), at(9)),
    alley2: spot(at(12), at(18)),
    cross: spot(c[0], c[c.length - 1]),
    cycle: [shops[0].x - shops[0].nx * 4.2, 1.6, shops[0].z - shops[0].nz * 4.2, shops[0].x + shops[0].nx * 2, 1.2, shops[0].z + shops[0].nz * 2],
    barber: [shops[1].x - shops[1].nx * 4.2, 1.6, shops[1].z - shops[1].nz * 4.2, shops[1].x + shops[1].nx * 2, 1.2, shops[1].z + shops[1].nz * 2],
    barberIn: [shops[1].x + shops[1].nx * .6, 1.5, shops[1].z + shops[1].nz * .6, shops[1].x + shops[1].nx * 3, 1, shops[1].z + shops[1].nz * 3],
    cycleIn: [shops[0].x + shops[0].nx * .5, 1.5, shops[0].z + shops[0].nz * .5, shops[0].x + shops[0].nx * 3, 1, shops[0].z + shops[0].nz * 3],
  }
}

export async function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  await Promise.all([loadRubbish(), loadPainted(), loadPeople(true)])
  await loadCrowd()
  await Promise.all([loadCushions(), loadSurfaceLight(), loadSalonLight()])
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
  if (params.get('walk') || !params.get('view')) return (await import('./walk')).walk(scene, camera, canvas)
  const name = params.get('view') || 'mouth'
  const all = views(), v = all[name] || all.mouth
  camera.position.set(v[0], v[1], v[2])
  camera.lookAt(v[3], v[4], v[5])
  return () => {}
}
