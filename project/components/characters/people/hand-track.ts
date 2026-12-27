// Timed places for a hand over a clip's loop. Between two keys the hand eases from one grip to the next; where a
// key leaves the hand free (w 0) the clip's own arm shows through. Solved with pose.ts, so the grip point, not the
// wrist, lands on the thing and the forearm takes the roll.
import * as T from 'three'
import type { Bones, Side } from './skeleton'
import { ease, hand, handTurn, holdOf } from './pose'

/** at: where the grip is to be. fingers and palm: the ways they face. w: how much of the hand is the key's. */
export type Grip = { t: number, w: number, at: T.Vector3 | (() => T.Vector3), fingers: T.Vector3, palm: T.Vector3, curl: number, arc: number,
  /** How far the elbow goes out from the body, where the usual would fold it under. */
  flare?: number }
export type Held = { flare: number, w: number, at: T.Vector3, fingers: T.Vector3, palm: T.Vector3, curl: number }

const none = new T.Vector3()
export const free = (t: number, curl = .2): Grip => ({ t, w: 0, at: none, fingers: none, palm: none, curl, arc: 0 })

export function track(keys: Grip[], duration: number) {
  keys.sort((a, b) => a.t - b.t)
  const out: Held = { flare: .5, w: 0, at: new T.Vector3(), fingers: new T.Vector3(), palm: new T.Vector3(), curl: 0 }
  const place = (key: Grip) => typeof key.at === 'function' ? key.at() : key.at
  return (time: number): Held => {
    const t = ((time % duration) + duration) % duration
    let i = keys.length - 1
    while (i > 0 && keys[i].t > t) i--
    if (keys[0].t > t) i = keys.length - 1
    const a = keys[i], b = keys[(i + 1) % keys.length]
    const span = (b.t - a.t + duration) % duration || duration, into = (t - a.t + duration) % duration
    const s = ease(into / span)
    out.w = a.w + (b.w - a.w) * s
    out.flare = (a.flare ?? .5) + ((b.flare ?? .5) - (a.flare ?? .5)) * s
    out.curl = a.curl + (b.curl - a.curl) * s
    // A free end has no place of its own: the hand comes from, or leaves to, wherever the clip has it.
    const from = a.w ? a : b, to = b.w ? b : a
    if (out.w > 0) {
      out.at.copy(place(from)).lerp(place(to), s)
      if (a.w && b.w) out.at.y += b.arc * Math.sin(Math.PI * s)
      out.fingers.copy(from.fingers).lerp(to.fingers, s)
      out.palm.copy(from.palm).lerp(to.palm, s)
    }
    return out
  }
}

const want = new T.Quaternion(), space = new T.Quaternion()
const at = new T.Vector3(), fingers = new T.Vector3(), palm = new T.Vector3()
const clip = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]

/**
 * Lays a hand on a grip given in the space of within. Call after the clip has posed the arms. A free hand is left
 * as the clip has it; on the way to or from a grip the joints turn from one arm to the other.
 */
export function lay(bones: Bones, side: Side, held: Held, within: T.Object3D, flare = held.flare) {
  if (held.w <= 0) return
  const joints = [bones[`arm${side}`], bones[`elbow${side}`], bones[`hand${side}`]]
  joints.forEach((joint, i) => clip[i].copy(joint.quaternion))
  within.updateWorldMatrix(true, false)
  within.getWorldQuaternion(space)
  fingers.copy(held.fingers).normalize().applyQuaternion(space)
  palm.copy(held.palm).normalize().applyQuaternion(space)
  want.copy(handTurn(side, fingers, palm))
  hand(bones, side, within.localToWorld(at.copy(held.at)), want, flare)
  if (held.w < 1) joints.forEach((joint, i) => joint.quaternion.slerpQuaternions(clip[i], want.copy(joint.quaternion), held.w))
}

/** The grip point of a hand as it now is, in the space of within. */
export function gripAt(bones: Bones, side: Side, within: T.Object3D, out: T.Vector3) {
  return within.worldToLocal(bones[`hand${side}`].localToWorld(out.copy(holdOf(side))))
}
