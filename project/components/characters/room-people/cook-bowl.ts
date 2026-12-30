// The left hand takes the near side of the enamel bowl, leaving the foot clear of the stand.
import * as T from 'three'
import type { Person } from '../people'
import { handTurn, holdOf } from '../people/pose'
import { HAND_SHAPES, mixShapes, opened, type HandShape } from './fingers'
import { hands, soft } from './hands'

// Radius and height in mm, from the foot to the rolled lip and back down the inside.
const outside = [[0, 0], [37, 0], [40, 1], [44, 4], [49, 10], [55, 19], [61, 31], [66, 44], [67, 47],
  [68.5, 48], [69, 49.5], [68.5, 51], [67, 52]]
const inside = [[65.5, 51.5], [65, 50], [65, 48], [64, 45], [59, 32], [53, 20], [47, 11], [42, 6], [37, 3], [0, 3]]
const profile = [...outside, ...inside].map(([r, y]) => new T.Vector2(r / 1000, y / 1000))
const shell = new T.LatheGeometry(profile, 48)
const enamel = new T.MeshStandardMaterial({ color: '#dfe4e0', roughness: .3 })

// The grip is just inside the wall at the first knuckles. +Z runs along the fingers.
const contact = new T.Vector3(.063, .042, 0)
const fingers = new T.Vector3(0, 0, 1)
const palm = new T.Vector3(-1, .42, 0).normalize()
const turn = handTurn('L', fingers, palm)
const grip = holdOf('L')

function cradle(self: Person) {
  const p = new T.Vector3()
  const start = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.bowl, .15)
  start.spread = .075
  // Close each finger to its own depth on the flaring side.
  const shape = self.wrap('L', point => {
    p.copy(point).sub(grip).applyQuaternion(turn).add(contact)
    const r = Math.hypot(p.x, p.z)
    let distance = Infinity
    for (let i = 1; i < outside.length; i++) {
      const a = profile[i - 1], b = profile[i]
      const dr = b.x - a.x, dy = b.y - a.y
      if (p.y >= a.y && p.y <= b.y && dy > 0 && (r - a.x) * dy <= (p.y - a.y) * dr) return -1
      const t = ((r - a.x) * dr + (p.y - a.y) * dy) / (dr * dr + dy * dy)
      const u = T.MathUtils.clamp(t, 0, 1)
      distance = Math.min(distance, Math.hypot(r - a.x - u * dr, p.y - a.y - u * dy))
    }
    return distance
  }, { from: start, most: 'wrapThick', free: 'bowl', gap: .0005 })
  const rim = new T.Vector3(.061, .062, -.021).sub(contact).applyQuaternion(turn.clone().invert()).add(grip)
  return self.fingerTo('L', 'thumb', rim, shape)
}

export function cookBowl(g: T.Group, self: Person, corner: T.Vector3) {
  const bowl = new T.Mesh(shell, enamel)
  const arm = hands(g, self), shut = cradle(self), open = opened(shut, .65)
  const target = new T.Vector3(), normal = new T.Vector3()
  const pour = new T.Vector3(.17, 1.105, .4), serve = new T.Vector3(.2, 1.045, .38)

  function move(beat: string, previous: string, t: number, travel: number, hold: number, free: HandShape) {
    const held = t - travel
    const taking = beat === 'pick' || beat === 'lift'
    const putting = beat === 'put' || beat === 'down'
    const leaving = previous === 'put' || previous === 'down'
    const carrying = beat === 'tip' || beat === 'serve'
    const reach = taking ? soft(t / travel) : leaving ? 1 - soft(t / travel) : putting || carrying ? 1 : 0
    const close = taking ? soft(held / hold) : putting ? 1 - soft(held / hold) : carrying ? 1 : 0
    const lift = carrying ? soft(t / travel) : putting ? 1 - soft(t / travel) : 0
    const tilt = beat === 'tip' ? 1.25 * soft(held / .5) * soft((hold - held) / .3) : 0
    bowl.position.lerpVectors(corner, beat === 'tip' || beat === 'put' ? pour : serve, lift)
    // Lift before crossing the edge of the stand. Give a little as each helping lands.
    bowl.position.y += .0005 + .035 * Math.sin(Math.PI * lift)
    if (beat === 'serve' && held > 0) {
      const phase = (held * 3 / hold) % 1
      bowl.position.y -= .006 * Math.sin(Math.PI * soft((phase - .5) / .4))
    }
    bowl.rotation.z = tilt
    bowl.updateMatrix()
    if (!reach) return
    target.copy(contact).applyMatrix4(bowl.matrix)
    target.x += .025 * (1 - close)
    normal.copy(palm).applyQuaternion(bowl.quaternion)
    arm.place('L', target, [0, 0, 1], [normal.x, normal.y, 0], reach, grip)
    self.shape('L', mixShapes(free, mixShapes(open, shut, close), reach))
  }
  return { bowl, move }
}
