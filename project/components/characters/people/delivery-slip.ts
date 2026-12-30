import * as T from 'three'
import { HAND_SHAPES, mixShapes } from '.'
import { pinchOf, poseHand } from './finger-play'
import { hands } from '../room-people/hands'
import type { living } from '../room-people/live'

type Worker = ReturnType<typeof living>
type Beat = { beat: string, t: number, travel: number }
const smooth = (n: number) => T.MathUtils.smoothstep(n, 0, 1)

export function deliverySlip(giver: Worker, receiver: Worker, slip: T.Group) {
  const workers = [giver, receiver] as const
  const sides = ['L', 'R'] as const
  const reach = workers.map(({ g, self }) => hands(g, self))
  const pinches = workers.map(({ self }, i) => pinchOf(self, sides[i]))
  const origin = new T.Vector3(), other = new T.Vector3(), centre = new T.Vector3(), across = new T.Vector3()
  const up = new T.Vector3(0, 1, 0), depth = new T.Vector3()
  const point = new T.Vector3(), local = new T.Vector3(), finger = new T.Vector3(), palm = new T.Vector3()
  const orientation = new T.Quaternion(), rotation = new T.Quaternion(), basis = new T.Matrix4()
  const inverse = new T.Matrix4()
  const positions = [new T.Vector3(), new T.Vector3()]
  const corners = [-.034, .034]

  return ({ beat, t, travel }: Beat) => {
    const forward = beat === 'offer', back = beat === 'back'
    const presenting = forward || back
    const reading = beat === 'wait'
    slip.visible = presenting || reading || beat === 'fetch' && t > .86 * travel || beat === 'stow' && t < .87 * travel
    if (!slip.visible) return

    giver.g.getWorldPosition(origin)
    receiver.g.getWorldPosition(other)
    across.copy(other).sub(origin).setY(0).normalize()
    depth.crossVectors(across, up).normalize()
    centre.copy(origin).lerp(other, .49).addScaledVector(up, 1.09)
    // Both actors are posed before the paper is placed. Each holds a
    // different edge, and ownership blends only after both have arrived.
    const arrived = smooth(t / Math.max(.001, travel * .82))
    const transfer = smooth((t - travel - .18) / .36)
    const weight = presenting ? forward ? transfer : 1 - transfer : reading ? 1 : 0
    const reachWeight = presenting ? arrived : reading || beat === 'stow' ? 1 - smooth(t / .48) : 0
    const tilt = reading ? .28 * smooth(t / .7) : back ? .28 * (1 - arrived) : 0
    orientation.setFromRotationMatrix(basis.makeBasis(across, up, depth))
    orientation.multiply(rotation.setFromAxisAngle(point.set(1, 0, 0), tilt))
    for (const [i, worker] of workers.entries()) {
      const side = sides[i], owns = i ? weight : 1 - weight
      const take = reachWeight
      const sign = i ? -1 : 1
      if (take > .002) {
        point.set(corners[i], 0, 0).applyQuaternion(orientation).add(centre)
        local.copy(point)
        worker.g.worldToLocal(local)
        inverse.copy(worker.g.matrixWorld).invert()
        finger.copy(across).multiplyScalar(sign).addScaledVector(up, -.32).transformDirection(inverse)
        palm.copy(up).negate().addScaledVector(depth, i ? -.22 : .22).transformDirection(inverse)
        reach[i].place(side, local, finger.toArray(), palm.toArray(), take, pinches[i].at, .51)
      }
      const grip = Math.max(take, owns)
      poseHand(worker.self, side, mixShapes(HAND_SHAPES.rest, pinches[i].shape, grip))
      const hand = worker.self.bones[`hand${side}`]
      hand.localToWorld(positions[i].copy(pinches[i].at))
      positions[i].sub(point.set(corners[i], 0, 0).applyQuaternion(orientation))
    }
    point.copy(positions[0]).lerp(positions[1], weight)
    slip.parent!.worldToLocal(slip.position.copy(point))
    slip.parent!.getWorldQuaternion(rotation).invert()
    slip.quaternion.copy(rotation.multiply(orientation))
    slip.updateWorldMatrix(false, true)
  }
}
