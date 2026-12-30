// Opt-in ?walk=keungReturn. Root curves from tools/motion/city/visit.py.
// The same travel, foot, collision and room loading code runs as for a player.
import * as T from 'three'
import route from './visit.json'
import type { Person } from '../../../../../components/characters/people'

type State = 'outward' | 'counter' | 'turn' | 'home' | 'done' | 'cancelled'
type Counter = { x: number, z: number, complete: boolean, speaking?: string }
type Position = { x: number, z: number }
const { sin, cos, atan2, hypot, abs, min, max } = Math
const { clamp, damp, smoothstep } = T.MathUtils
const wrap = (angle: number) => atan2(sin(angle), cos(angle))
const bearing = (p: Position, to: number[]) => atan2(p.x - to[0], p.z - to[1])
const gap = (p: Position, to: number[]) => hypot(p.x - to[0], p.z - to[1])

// Drive by actual progress on the floor. A closed door or an unloaded room
// cannot spend distance, miss the conversation or skip to a later step.
function follow(points: number[][]) {
  let index = 1
  return (p: Position) => {
    const end = points.length - 1
    while (index < end && gap(p, points[index]) < .27) index++
    const next = points[index], left = gap(p, points[end])
    const yaw = bearing(p, next), after = points[min(end, index + 2)]
    const bend = abs(wrap(bearing(p, after) - yaw))
    const pace = next[2] * (1 - .35 * smoothstep(bend, .08, .62))
    const speed = min(pace, max(.055, left * 2.4))
    return { yaw, speed, gaze: next[3], finished: index === end && left < .015 }
  }
}

export function visit() {
  const [x, z] = route.outward[0]
  const start = { x, z, yaw: bearing({ x, z }, route.outward[2]), pitch: .12 }
  const outward = follow(route.outward), home = follow(route.home)
  let state: State = 'outward', gaze = 0, attention = 0, answer = 0, nod = 0, finished = 0
  let raised = 0, phase = 0, talking = false
  const active = () => state !== 'cancelled' && state !== 'done'
  function cancel() {
    state = 'cancelled'
  }

  function guide(person: Person, dt: number, counter: Counter) {
    if (!active() || dt <= 0) return
    const { model } = person, p = model.position
    let yaw = model.rotation.y, speed = 0, look = 0
    if (state === 'outward' || state === 'home') {
      const motion = (state === 'home' ? home : outward)(p)
      if (motion.finished) {
        state = state === 'home' ? 'done' : 'counter'
        if (state === 'done') return
      } else {
        yaw = motion.yaw
        speed = motion.speed
        look = motion.gaze
      }
    }
    if (state === 'counter') {
      yaw = atan2(p.x - counter.x, p.z - counter.z)
      if (counter.complete && !counter.speaking) {
        finished += dt
        if (finished >= .86) state = 'turn'
      }
    }
    if (state === 'turn') {
      yaw = bearing(p, route.home[2])
      if (abs(wrap(yaw - model.rotation.y)) < .065) state = 'home'
    }
    const off = wrap(yaw - model.rotation.y)
    if (speed === 0) {
      // Pivot with two planted steps. gait.ts reads this turn even at rest.
      model.rotation.y += clamp(off * (1 - Math.exp(-dt * 8)), -2.3 * dt, 2.3 * dt)
      look = clamp(off * .5, -.48, .48)
    }
    const facing = state === 'counter'
    const speaking = facing && counter.speaking === 'mei'
    if (speaking && !talking) { phase = 0; raised++ }
    talking = speaking
    phase += dt
    gaze = damp(gaze, look, 6, dt)
    attention = damp(attention, facing ? 1 : 0, 4, dt)
    answer = damp(answer, speaking ? 1 : 0, 6, dt)
    nod = finished && finished < .72 ? sin(Math.PI * finished / .72) ** 2 : 0
    // Keep the boom in the open doorway as she turns to Keung.
    return { x: -sin(yaw) * speed / 1.35, z: -cos(yaw) * speed / 1.35, yaw: facing ? -1.69 : yaw }
  }

  const eye = new T.Vector3(), from = new T.Vector3(), startTurn = new T.Quaternion()
  // At the counter an ordinary chase camera rides up against the wall. Ease
  // into the doorway, keeping both speakers above the subtitle line.
  function frame(camera: T.PerspectiveCamera, p: T.Vector3, keeper: Position) {
    if (!active() || attention < .002) return
    const mix = smoothstep(attention, .012, .98)
    const wide = smoothstep(camera.aspect, .48, 1.22)
    eye.set(.65 + .38 * wide, p.y + 1.27, .59 + .17 * wide)
    const left = atan2(p.z - eye.z, p.x - eye.x)
    const right = atan2(keeper.z - eye.z, keeper.x - eye.x)
    const bearing = left + (right - left) * (.52 - .06 * answer * wide)
    from.copy(camera.position)
    startTurn.copy(camera.quaternion)
    camera.position.copy(eye)
    camera.lookAt(eye.x + cos(bearing), eye.y - .205, eye.z + sin(bearing))
    camera.position.lerp(from, 1 - mix)
    camera.quaternion.slerp(startTurn, 1 - mix)
  }

  // Body motion is additive over her actual stride. Lips and facial expression
  // stay with the same speaker and voice clock as a player-led encounter.
  function act({ bones }: Person) {
    if (!active()) return
    const emphasis = answer * (.075 * sin(phase * 5) + .035 * sin(phase * 8.1))
    const lift = .216 * attention - .138 * nod + emphasis
    bones.neck.rotation.y += gaze * .4
    bones.head.rotation.y += gaze * .6
    bones.neck.rotation.x += lift * .35
    bones.head.rotation.x += lift * .65
    bones.head.rotation.z += .044 * (attention - answer)
    // Lead with a forearm on the question, let it settle while listening.
    const side = raised % 2 ? 'R' : 'L'
    const gesture = answer * (1 - smoothstep(phase, 1, 2.15))
    bones[`arm${side}`].rotation.x += .29 * gesture
    bones[`elbow${side}`].rotation.x += .83 * gesture
    bones[`hand${side}`].rotation.z += (side === 'R' ? -.17 : .17) * gesture
  }
  return { start, active, cancel, guide, act, frame, get state() { return state } }
}
