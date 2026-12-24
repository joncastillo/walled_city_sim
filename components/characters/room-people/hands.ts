// Hands that work with things: turn a wrist the way a person would, put any point of the hand on a mark,
// seat a thing in the hand so it moves with it, and open and close the fingers without a jump.
import * as T from 'three'
import type { Person } from '../people'
import { hand, handTurn, holdOf, palmOf } from '../people/pose'
import type { Side } from '../people/skeleton'

export type Way = [number, number, number]

// Smooth 0 to 1, and a stretch that rises after `from` and falls before `to`.
export const soft = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10) }
export const during = (t: number, from: number, to: number, rise = .7, fall = rise) => soft((t - from) / rise) * soft((to - t) / fall)

// g is the group the caller draws in. Every point and direction given here is in its space.
export function hands(g: T.Object3D, person: Person) {
  const { bones } = person
  const at = new T.Vector3(), off = new T.Vector3(), grip = new T.Vector3()
  const way = new T.Vector3(), face = new T.Vector3(), turned = new T.Quaternion(), now = new T.Quaternion(), group = new T.Quaternion()
  const was = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
  const closed = { L: -1, R: -1 }

  // A point of the hand (in the hand bone's own space) as it stands now.
  function inHand(side: Side, local: T.Vector3, out: T.Vector3) {
    const bone = bones[`hand${side}`]
    bone.updateWorldMatrix(true, false)
    return g.worldToLocal(bone.localToWorld(out.copy(local)))
  }
  // The way a direction of the hand points.
  function dirInHand(side: Side, local: T.Vector3, out: T.Vector3) {
    const bone = bones[`hand${side}`]
    bone.updateWorldMatrix(true, false)
    bone.getWorldQuaternion(now)
    g.getWorldQuaternion(group).invert()
    return out.copy(local).applyQuaternion(now).applyQuaternion(group).normalize()
  }

  // Bring `local` of the hand to `point`, fingers pointing one way and the palm facing another, by weight
  // from the pose the body clip left. With no point the hand stays where it is and only turns. flare sets
  // how far the elbow stands out from the body. Call after the clip has placed the arms.
  function place(side: Side, point: T.Vector3 | null, fingers: Way, palm: Way, weight: number, local = holdOf(side), flare = .75) {
    if (weight < .002) return
    const joints = [bones[`arm${side}`], bones[`elbow${side}`], bones[`hand${side}`]]
    joints.forEach((joint, i) => was[i].copy(joint.quaternion))
    g.updateWorldMatrix(true, false)
    g.getWorldQuaternion(group)
    way.fromArray(fingers).normalize().applyQuaternion(group)
    face.fromArray(palm).normalize().applyQuaternion(group)
    turned.copy(handTurn(side, way, face))
    // Turn and travel together: first the turn part way from how the hand is now.
    joints[2].updateWorldMatrix(true, false)
    joints[2].getWorldQuaternion(now)
    now.slerp(turned, weight)
    inHand(side, holdOf(side), grip)
    if (point) {
      off.copy(holdOf(side)).sub(local).applyQuaternion(now)
      at.copy(point)
      g.localToWorld(at).add(off)
      g.worldToLocal(at)
      grip.lerp(at, weight)
    }
    hand(bones, side, g.localToWorld(at.copy(grip)), now, flare)
    // The solver hangs the elbow its own way, so ease the arm over to it as the hand is taken over.
    const share = Math.min(1, weight * 2.5)
    joints.forEach((joint, i) => joint.quaternion.copy(was[i].slerp(joint.quaternion, share)))
    joints[0].updateWorldMatrix(false, true)
  }

  // Turn only the wrist (the forearm taking most of the roll), leaving the arm where the body clip has it. For a
  // thing the hand travels with, such as a handle: nothing here can jump as the arm moves.
  const roll = new T.Quaternion(), swing = new T.Quaternion(), local = new T.Quaternion(), rest = new T.Quaternion(), up = new T.Vector3(0, 1, 0)
  function turnWrist(side: Side, fingers: Way, palm: Way, weight: number) {
    if (weight < .002) return
    const fore = bones[`elbow${side}`], wrist = bones[`hand${side}`]
    g.updateWorldMatrix(true, false)
    g.getWorldQuaternion(group)
    way.fromArray(fingers).normalize().applyQuaternion(group)
    face.fromArray(palm).normalize().applyQuaternion(group)
    fore.updateWorldMatrix(true, false)
    local.copy(fore.getWorldQuaternion(now)).invert().multiply(handTurn(side, way, face))
    if (local.w < 0) local.set(-local.x, -local.y, -local.z, -local.w)
    const twist = 2 * Math.atan2(local.y, local.w)
    swing.copy(local).multiply(roll.setFromAxisAngle(up, -twist))
    const bent = rest.identity().angleTo(swing)
    if (bent > 1.15) swing.slerp(rest, 1 - 1.15 / bent)
    // No forearm rolls further than this, and it eases back to none where the roll would wrap round.
    const rolled = Math.sign(twist) * Math.max(0, Math.min(Math.abs(twist), 2.3, (Math.PI - Math.abs(twist)) * 3)) * weight
    fore.quaternion.multiply(roll.setFromAxisAngle(up, rolled * .7))
    wrist.quaternion.slerp(roll.setFromAxisAngle(up, rolled * .3).premultiply(swing.slerp(rest, 1 - weight)), 1)
    fore.updateWorldMatrix(false, true)
  }

  // Zero is open and one is a fist. The fingers take a moment to get there, and are never quite still.
  function fingers(side: Side, amount: number, dt: number, time = 0, idle = .025) {
    closed[side] = closed[side] < 0 ? amount : T.MathUtils.damp(closed[side], amount, 7, dt)
    const stir = idle * Math.sin(time * 1.3 + (side === 'L' ? 0 : 2.1)) * Math.sin(time * .47)
    person.close(side, Math.max(0, closed[side] + stir))
  }

  return { inHand, dirInHand, place, turnWrist, fingers, grip: holdOf, palm: palmOf }
}

// Quiet breathing through the chest and shoulders. Call before the arms are solved, so hands stay put.
export function breathe(person: Person, time: number, depth = 1, rate = 1.6) {
  const breath = Math.sin(time * rate) * depth
  person.bones.torso.rotateX(-.009 * breath)
  person.bones.torso.rotateZ(.004 * depth * Math.sin(time * rate * .37))
  person.model.updateMatrixWorld(true)
}
