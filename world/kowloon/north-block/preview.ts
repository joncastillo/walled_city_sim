import * as T from 'three'
import { northBlock } from './build'
import { alleyBMetres, crossLane, fromPlan, type Plan } from './plan'
import { loadRubbish } from '../../../components/props/rubbish'
import { loadPainted } from '../../../materials/painted'
import { loadCrowd, loadPeople } from '../../../components/characters/people'
import { shops } from './shops'
import { pointAt, stair, storeyRise } from './elevation'
import { loadCushions } from '../studies/hairdresser/cushions'
import { loadSalonLight, loadSurfaceLight } from '../studies/hairdresser/indirect'
import { tier } from '../../../engine/quality'

// ?preview=block&view=top|road|mouth|alley|alley2|cross
// Camera spots come from the traced alley, so they stay inside it when the trace is refitted.
function views(): Record<string, [number, number, number, number, number, number]> {
  const a = alleyBMetres, c = crossLane.map(fromPlan), at = (k: number) => a[Math.min(k, a.length - 1)]
  const spot = (from: Plan, to: Plan, y = 1.65): [number, number, number, number, number, number] => [from[0], y, from[1], to[0], y - .05, to[1]]
  return {
    top: [8, 120, 40, 8, 0, 40],
    road: [-8, 1.7, -9, 4, 3, 2],
    roadup: [-6, 1.7, -8, 8, 17, 1],
    mouth: [at(0)[0], 1.65, -3.5, at(4)[0], 1.7, at(4)[1]],
    alley: spot(at(4), at(9)),
    alley2: spot(at(12), at(18)),
    cross: spot(c[0], c[c.length - 1]),
    cycle: [shops[0].x - shops[0].nx * 4.2, 1.6, shops[0].z - shops[0].nz * 4.2, shops[0].x + shops[0].nx * 2, 1.2, shops[0].z + shops[0].nz * 2],
    barber: [shops[1].x - shops[1].nx * 4.2, 1.6, shops[1].z - shops[1].nz * 4.2, shops[1].x + shops[1].nx * 2, 1.2, shops[1].z + shops[1].nz * 2],
    barberIn: [shops[1].x + shops[1].nx * .6, 1.5, shops[1].z + shops[1].nz * .6, shops[1].x + shops[1].nx * 3, 1, shops[1].z + shops[1].nz * 3],
    stair: (() => { const a = pointAt(stair.s - 3), b = pointAt(stair.s + 4); return [a.x, 1.6, a.z, b.x + b.nx * .5, 1.8, b.z + b.nz * .5] })(),
    passage: (() => { const a = pointAt(stair.s + 4 * stair.tread * 3 + 3), b = pointAt(stair.s + 12 * stair.tread + 9); return [a.x + a.nx * .45, storeyRise + 1.55, a.z + a.nz * .45, b.x + b.nx * .45, storeyRise + 1.4, b.z + b.nz * .45] })(),
    gallery: (() => { const a = pointAt(stair.s + 5), b = pointAt(stair.s + 9); return [a.x + a.nx * .5, storeyRise + 1.5, a.z + a.nz * .5, b.x + b.nx * .6, storeyRise + 1.1, b.z + b.nz * .6] })(),
    cycleIn: [shops[0].x + shops[0].nx * .5, 1.5, shops[0].z + shops[0].nz * .5, shops[0].x + shops[0].nx * 3, 1, shops[0].z + shops[0].nz * 3],
  }
}

const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// 0 in the open on the road, 1 inside an alley.
export function enclosure(x: number, z: number) {
  const d = Math.min(distTo(x, z, alleyBMetres), distTo(x, z, crossLane.map(fromPlan)))
  return (1 - sm(.6, 2.4, d)) * sm(1, 4, z)
}
function distTo(x: number, z: number, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return best
}

export async function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  await Promise.all([loadRubbish(), loadPainted(), loadPeople(true)])
  await loadCrowd()
  await Promise.all([loadCushions(), loadSurfaceLight(), loadSalonLight()])
  scene.background = new T.Color('#8f9aa3')
  scene.fog = new T.Fog('#8f9aa3', 30, 140)
  const sky = new T.HemisphereLight('#a9b6c4', '#3b3832', 1.5)
  scene.add(northBlock(), sky)
  const sun = new T.DirectionalLight('#ffe8c4', 1.1)
  sun.position.set(-30, 60, 20)
  scene.add(sun)
  // Daylight does not reach the floor of a 2 m lane between 12-storey walls (study-0, study-4, moma96, blue5). Sky and sun
  // fade out with how enclosed the viewer is, so the lane is lit only by tubes, doorways and shop light.
  scene.userData.enclose = (x: number, z: number) => {
    const e = enclosure(x, z)
    sky.intensity = 1.5 - 1.28 * e
    sun.intensity = 1.1 * (1 - e)
    const dim = new T.Color('#8f9aa3').multiplyScalar(1 - .55 * e)
    ;(scene.background as T.Color).copy(dim)
    ;(scene.fog as T.Fog).color.copy(dim)
  }
  // Weak tube light every 8 m along alley B, the only light inside the lane.
  for (const [x, z] of [3, 11, 19, 27, 35, 43].map(s => alleyBMetres[Math.min(alleyBMetres.length - 1, Math.round(s / 4))])) {
    const lamp = new T.PointLight('#cfe8d8', 9, 7, 1.6)
    lamp.position.set(x, 2.5, z)
    scene.add(lamp)
  }
  // The cross lane has the same weak tube light, so it is not black: every 8 m along it, fewer on Low.
  const crossLine = crossLane.map(fromPlan)
  for (let k = 0; k < (tier === 'low' ? 2 : 4); k++) {
    const [x, z] = crossLine[Math.min(crossLine.length - 1, 3 + k * 6)]
    const lamp = new T.PointLight('#cfe8d8', 9, 7, 1.6)
    lamp.position.set(x, 2.5, z)
    scene.add(lamp)
  }
  const params = new URLSearchParams(location.search)
  camera.far = 400
  camera.updateProjectionMatrix()
  if (params.get('walk') || !params.get('view')) return (await import('./walk')).walk(scene, camera, canvas)
  const name = params.get('view') || 'mouth'
  // ?cam=x,y,z,tx,ty,tz places the camera exactly, so two builds can be compared from the same spot.
  const cam = params.get('cam')?.split(',').map(Number)
  const all = views(), v = cam && cam.length === 6 ? cam as [number, number, number, number, number, number] : all[name] || all.mouth
  camera.position.set(v[0], v[1], v[2])
  camera.lookAt(v[3], v[4], v[5])
  scene.userData.enclose(v[0], v[2])
  return () => {}
}
