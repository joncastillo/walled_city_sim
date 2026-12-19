import * as T from 'three'
import { controls } from '../../../apps/controls'
import { cameraBoom } from '../../../engine/boom'
import { mei } from '../../../components/characters/mei'
import { loadPeople } from '../../../components/characters/people'
import { insideShop } from './shops'
import { floorAt, standable } from './elevation'
import { tier } from '../../../engine/quality'
import { laneFloorAt } from './ground'
import { traffic } from '../tung-tau-tsuen/shops/traffic'
import { alleyBMetres, alleyWidth, crossLane, fromPlan, type Plan } from './plan'

const cross = crossLane.map(fromPlan)

function distToLine(x: number, z: number, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1]
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return best
}

// Where Mei can stand: the pavement and road in front of the block, alley B and the cross lane. Everything
// else is a lot wall until the units get their own doors.
export function openAt(x: number, z: number, r = .2, y = 0) {
  if (y > .6) return standable(x, z, y)
  if (insideShop(x, z, r)) return true
  if (z >= -.1 && z < 1.2 && Math.abs(x) < 70) return true
  if (z < -.1 + 0 && z > -14 && Math.abs(x) < 70) return z < -r * 0 - .05 || distToLine(x, z, alleyBMetres) < alleyWidth / 2
  return distToLine(x, z, alleyBMetres) < alleyWidth / 2 - r || distToLine(x, z, cross) < alleyWidth * .5 - r
}

export async function walk(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  document.querySelector('main')!.hidden = false
  await loadPeople(true)
  const input = controls(canvas, Math.PI, .12)
  const girl = mei({ schoolbag: false }), pos = girl.model.position
  pos.set(0, .006, -3)
  girl.model.rotation.y = Math.PI
  scene.add(girl.model)
  // Cars and a double-decker pass along the road. Mei waits for them before stepping out (G64).
  const road = traffic(scene, tier === 'low', { x: 0, z: 0 }, [-12.6, -8.2], true)
  const boom = cameraBoom((x, z) => openAt(x, z, .05, pos.y))
  const behind = new T.Vector3()
  const tickers: ((t: number, dt: number, at: T.Vector3) => void)[] = scene.children.flatMap(c => c.userData.tickers ?? [])
  const rooms: T.Object3D[] = scene.children.flatMap(c => c.userData.rooms ?? [])
  return (time: number, dt: number) => {
    // Shop interiors are only drawn when close, which keeps a phone's draw count down.
    for (const room of rooms) room.visible = room.position.distanceTo(pos) < (tier === 'low' ? 6 : 24)
    scene.userData.enclose?.(pos.x, pos.z)
    for (const tick of tickers) tick(time, dt, pos)
    road.update(dt, pos)
    const { direction, yaw, pitch, running } = input(dt)
    const step = direction.multiplyScalar(dt * 1.82 * (running ? 1.85 : 1))
    const last = pos.clone()
    const stalls: { x: number, z: number, hw: number, hd: number }[] = scene.userData.blockers ?? []
    const free = (x: number, z: number) => road.clear(x, z) && stalls.every(b => Math.abs(x - b.x) > b.hw + .2 || Math.abs(z - b.z) > b.hd + .2)
    if (openAt(pos.x + step.x, pos.z, .2, pos.y) && free(pos.x + step.x, pos.z)) pos.x += step.x
    if (openAt(pos.x, pos.z + step.z, .2, pos.y) && free(pos.x, pos.z + step.z)) pos.z += step.z
    // Along a diagonal wall neither axis alone may be free. Try the same step turned a little either way so Mei slides.
    if (pos.x === last.x && pos.z === last.z && step.lengthSq() > 0) for (const a of [.35, -.35, .7, -.7]) {
      const sx = step.x * Math.cos(a) - step.z * Math.sin(a), sz = step.x * Math.sin(a) + step.z * Math.cos(a)
      if (openAt(pos.x + sx, pos.z + sz, .2, pos.y) && free(pos.x + sx, pos.z + sz)) { pos.x += sx; pos.z += sz; break }
    }
    // On level ground the feet follow the pitted lane floor, eased so the height never moves more than 2 cm a frame.
    const base = floorAt(pos.x, pos.z, pos.y)
    const foot = (laneFloorAt(pos.x, pos.z) * 2 + laneFloorAt(pos.x + .1, pos.z) + laneFloorAt(pos.x - .1, pos.z) + laneFloorAt(pos.x, pos.z + .1) + laneFloorAt(pos.x, pos.z - .1)) / 6
    const want = base === 0 ? foot + .006 : base + .006
    pos.y += base === 0 ? Math.max(-.02, Math.min(.02, want - pos.y)) : want - pos.y
    const speed = dt ? pos.distanceTo(last) / dt : 0
    if (speed > .01) {
      const delta = Math.atan2(-step.x, -step.z) - girl.model.rotation.y
      girl.model.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16))
    }
    girl.animate(time, dt, speed)
    behind.set(Math.sin(yaw), 0, Math.cos(yaw))
    // Move towards eye level when looking up instead of orbiting below the floor.
    const lookingUp = T.MathUtils.smoothstep(-pitch, .09, .68)
    const reach = T.MathUtils.lerp(2.4, .68, lookingUp)
    const distance = boom(pos.x, pos.z, yaw, reach, dt)
    camera.position.copy(pos).addScaledVector(behind, distance)
    const { x, z } = camera.position
    const floor = Math.max(floorAt(x, z, pos.y), laneFloorAt(x, z))
    const height = T.MathUtils.lerp(1.33 + distance * pitch, 1.49, lookingUp)
    camera.position.y = Math.max(floor + .15, pos.y + height)
    camera.rotation.order = 'YXZ'
    camera.rotation.set(-(pitch + .045), yaw, 0)
    girl.model.visible = distance > .34
    const label = document.querySelector('h1')!
    const place = pos.z < 0 ? 'Tung Tau Tsuen Road' : distToLine(pos.x, pos.z, cross) < 1 && distToLine(pos.x, pos.z, alleyBMetres) > 1 ? 'Cross lane' : 'Alley B'
    if (label.textContent !== place) label.textContent = place
  }
}
