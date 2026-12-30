import * as T from 'three'
import { hands } from '../room-people/hands'
import { mixShapes, type Person, type HandShape } from '../people'

const { damp, smoothstep, clamp } = T.MathUtils
type Neighbour = { x: number, z: number, height: number }

// An open palm briefly follows the outside of the nearby person's
// upper arm while Mei turns her shoulders through the gap.
export function passingPose(person: Person, handShape: (side: 'L' | 'R') => HandShape) {
  const { model, bones } = person
  const grips = hands(model, person), target = new T.Vector3(), local = new T.Vector3(), palm = new T.Vector3()
  let amount = 0, side: 'L' | 'R' = 'L'
  return (other: Neighbour | undefined, dt: number) => {
    const dx = other ? other.x - model.position.x : 0
    const dz = other ? other.z - model.position.z : 0
    const gap = Math.hypot(dx, dz)
    if (other && gap > .1) {
      model.worldToLocal(local.set(other.x, other.height, other.z))
      const wanted = local.x < 0 ? 'L' : 'R'
      if (amount < .10 || wanted === side) {
        side = wanted
        const reach = smoothstep(Math.abs(local.x), .12, .23) * (1 - smoothstep(gap, .33, .49))
        amount = damp(amount, reach, reach > amount ? 11 : 14, dt)
        target.set(other.x - .155 * dx / gap, clamp(other.height, model.position.y + .83, model.position.y + 1.04), other.z - .155 * dz / gap)
        model.worldToLocal(target)
      } else amount = damp(amount, 0, 16, dt)
    } else amount = damp(amount, 0, 15, dt)
    if (amount < .015) return
    const sign = side === 'L' ? -1 : 1
    bones.torso.rotateY(-sign * .50 * amount)
    bones.torso.rotateZ(sign * .12 * amount)
    model.updateMatrixWorld(true)
    palm.set(target.x, 0, target.z).normalize()
    grips.place(side, target, [0, 1, -.12], palm.toArray(), amount, undefined, .38)
    person.shape(side, mixShapes(handShape(side), {
      index: [.10, .12, .07], middle: [.13, .13, .09],
      ring: [.17, .16, .12], little: [.24, .18, .15],
      thumb: [.25, .30, .14, .12], spread: .08,
    }, amount))
  }
}
