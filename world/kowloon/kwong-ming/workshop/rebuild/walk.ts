import * as T from 'three'
import { local, type Pixel } from '../map'
import trace from '../trace.json'
import { ground, shell } from './shell'

// Walk the dressed 1:1 street. Open with ?preview=street. WASD to walk, drag to look.
export function rebuilt(scene:T.Scene, camera:T.PerspectiveCamera, canvas:HTMLElement) {
  const at = (p:number[]) => local(p as Pixel)
  scene.background = new T.Color('#9fb0bd')
  scene.fog = new T.FogExp2('#2b3236', .022)
  scene.add(new T.HemisphereLight('#aebccb', '#3a342c', .75))
  shell(scene)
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
  const open = (px:number, pz:number) => [[-.2, 0], [.2, 0], [0, -.2], [0, .2]].every(([dx, dz]) => ground(px + dx, pz + dz))
  const along = (pz:number) => spot.x + (ahead.x - spot.x) * (pz - spot.z) / (ahead.z - spot.z)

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
