import * as T from 'three'
import { local, type Pixel } from '../../../survey/map'
import trace from '../../../survey/trace.json'
import { foldGate } from '../fold-gate'
import { ground, shell } from './shell'

// The area being worked up to full detail: the 26 m from the start to the north junction. A shut gate ends it.
// ?full opens the whole traced street to the road end.
const limit = new URLSearchParams(location.search).has('full') ? -200 : -18

// Walk the dressed 1:1 street. Open with ?preview=street. WASD to walk, drag to look.
export function rebuilt(scene:T.Scene, camera:T.PerspectiveCamera, canvas:HTMLElement) {
  const at = (p:number[]) => local(p as Pixel)
  scene.background = new T.Color('#9fb0bd')
  scene.fog = new T.FogExp2('#2b3236', .022)
  scene.add(new T.HemisphereLight('#aebccb', '#3a342c', .75))
  shell(scene)
  const spot0 = at(trace.start), ahead0 = at(trace.end)
  const middle = spot0.x + (ahead0.x - spot0.x) * (limit - spot0.z) / (ahead0.z - spot0.z)
  let west = middle, east = middle
  while (west > middle - 4 && ground(west - .05, limit)) west -= .05
  while (east < middle + 4 && ground(east + .05, limit)) east += .05
  // foldGate is drawn on the plane x = -1.43 and runs along z; turned a quarter it closes the street.
  const gate = new T.Group()
  gate.rotation.y = Math.PI / 2
  gate.position.z = limit - 1.43
  foldGate(gate, -1, (west + east) / 2, 2.4, east - west + .1, 0)
  if (limit > -100) scene.add(gate)
  const spot = at(trace.start), ahead = at(trace.end)
  let x = spot.x, z = spot.z, yaw = Math.atan2(spot.x - ahead.x, spot.z - ahead.z), pitch = 0
  // A few tubes that follow the walker, hung every seven metres along the way.
  const tubes = Array.from({ length:5 }, () => new T.PointLight('#e8f0ff', 5, 9, 1.6))
  scene.add(...tubes)
  const held = new Set<string>()
  addEventListener('keydown', e => held.add(e.code))
  addEventListener('keyup', e => held.delete(e.code))
  canvas.addEventListener('pointermove', e => {
    if (!e.buttons) return
    yaw -= e.movementX * .004
    pitch = Math.max(-1.4, Math.min(1.4, pitch - e.movementY * .004))
  })
  camera.far = 300
  camera.updateProjectionMatrix()
  camera.rotation.order = 'YXZ'
  // ?z=-12 starts further along, for checking a spot.
  const from = Number(new URLSearchParams(location.search).get('z') ?? NaN)
  const open = (px:number, pz:number) => pz > limit + .3 && [[-.2, 0], [.2, 0], [0, -.2], [0, .2]].every(([dx, dz]) => ground(px + dx, pz + dz))
  const along = (pz:number) => spot.x + (ahead.x - spot.x) * (pz - spot.z) / (ahead.z - spot.z)

  if (from <= spot.z && from > limit) { z = from; x = along(from) }

  return (_time:number, step:number) => {
    const forward = +(held.has('KeyW') || held.has('ArrowUp')) - +(held.has('KeyS') || held.has('ArrowDown'))
    const side = +(held.has('KeyD') || held.has('ArrowRight')) - +(held.has('KeyA') || held.has('ArrowLeft'))
    const dx = (side * Math.cos(yaw) - forward * Math.sin(yaw)) * step * 2.4
    const dz = (-side * Math.sin(yaw) - forward * Math.cos(yaw)) * step * 2.4
    if (open(x + dx, z)) x += dx
    if (open(x, z + dz)) z += dz
    camera.position.set(x, 1.45, z)
    camera.rotation.set(pitch, yaw, 0)
    tubes.forEach((tube, i) => {
      const tz = (Math.round(z / 7) + i - 2) * 7
      tube.position.set(along(tz), 2.5, tz)
    })
  }
}
