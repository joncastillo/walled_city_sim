// Putting a hand on a thing: the grip goes to a point in the body's own space (facing -Z, the right hand towards
// +x), the hand is turned by where its fingers and palm face, and the forearm takes most of the roll. A weight
// below one blends it over what the arm was doing, so a hand can arrive on a thing and leave it again.
import * as T from 'three'
import type { Person } from '../people'
import type { Side } from '../people/skeleton'
import { hand, handTurn, holdOf, palmRound } from '../people/pose'

export function holder(self: Person) {
  const { bones, model } = self
  const f = new T.Vector3(), p = new T.Vector3(), at = new T.Vector3(), turn = new T.Quaternion()
  const was = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
  function place(side: Side, point: T.Vector3, fingers: T.Vector3, palm: T.Vector3, weight: number, flare: number) {
    if (weight <= .001) return
    const joints = [bones[`arm${side}`], bones[`elbow${side}`], bones[`hand${side}`]]
    joints.forEach((bone, i) => was[i].copy(bone.quaternion))
    model.getWorldQuaternion(turn)
    f.copy(fingers).normalize().applyQuaternion(turn)
    p.copy(palm).normalize().applyQuaternion(turn)
    hand(bones, side, model.localToWorld(at.copy(point)), handTurn(side, f, p), flare)
    joints.forEach((bone, i) => bone.quaternion.slerp(was[i], 1 - Math.min(1, weight)))
    model.updateMatrixWorld(true)
  }
  const thumbward = new T.Vector3(), ahead = new T.Vector3()
  // The fingers wrapped round something that runs towards the thumb through the point.
  function round(side: Side, point: T.Vector3, along: T.Vector3, fingers: T.Vector3, weight: number, flare = .4) {
    thumbward.copy(along).normalize()
    ahead.copy(fingers).projectOnPlane(thumbward).normalize()
    place(side, point, ahead, palmRound(side, ahead, thumbward), weight, flare)
  }
  // Where the grip of a hand now is, in the space of `of`.
  function grasp(side: Side, of: T.Object3D, out: T.Vector3) {
    bones[`hand${side}`].updateWorldMatrix(true, false)
    return of.worldToLocal(bones[`hand${side}`].localToWorld(out.copy(holdOf(side))))
  }
  return { place, round, grasp }
}
