import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'

// Poses and hand work for the people of the shops. The rig is described in ./people-pose.ts: the figure faces -z,
// x is to its right; a positive x turn swings a hip forward, knees bend with negative x.
type Side = 'L' | 'R'

// Seat the figure. hipY is the height of the hip joint above the floor it is on (about 9 cm above the seat),
// soleY the height of what the feet rest on, heel the ankle's height above the sole. `spread` opens the knees;
// `forward` slopes the shins so the feet lie ahead of the knees (negative tucks them back under the seat).
export function sit(body: Person, hipY: number, soleY: number, heel: number, spread = .14, forward = 0) {
  const b = body.bones, thigh = b.kneeL.position.length(), shin = b.ankleL.position.length()
  const drop = T.MathUtils.clamp((hipY - shin * Math.cos(forward) - soleY - heel) / thigh, -.25, 1), a = Math.acos(drop)
  b.hips.position.y = hipY
  for (const side of ['L', 'R'] as const) {
    const hip = b[`hip${side}`]
    // Turn about the vertical first, so the spread stays level however high the knee is.
    hip.rotation.order = 'YXZ'
    hip.rotation.set(a, side === 'L' ? spread : -spread, 0)
    b[`knee${side}`].rotation.x = forward - a
    b[`ankle${side}`].rotation.x = -forward
  }
}

// Put a thing in a hand: its origin in the palm, its own +y and +z along the two directions given in the world.
// `shift` moves it in the hand's own space (metres), where -y runs out toward the fingers.
export function hold(body: Person, side: Side, thing: T.Object3D, up: T.Vector3, front: T.Vector3, shift: [number, number, number] = [0, 0, 0]) {
  const hand = body.bones[`hand${side}`]
  hand.updateWorldMatrix(true, false)
  const y = up.clone().normalize(), x = new T.Vector3().crossVectors(y, front).normalize(), z = new T.Vector3().crossVectors(x, y)
  thing.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert()).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)))
  thing.position.set(shift[0], -.085 + shift[1], shift[2])
  hand.add(thing)
}
