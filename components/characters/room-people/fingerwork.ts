// Finger poses for the people at the altar and along the brush bench: idle hands that are never quite still,
// opening before a hand takes a thing, and where a held thing lies in the hand for fitting the fingers to it.
import * as T from 'three'
import type { Person } from '../people'
import type { Side } from '../people/skeleton'
import { FINGERS, HAND_SHAPES, mixShapes, type HandShape } from '../people/hand'
import { handTurn } from '../people/pose'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }

/** A hand with nothing to do: curled a little, each finger on its own slow time. */
export function idle(time: number, phase: number): HandShape {
  const out = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.rest, 0)
  FINGERS.forEach((which, i) => {
    const drift = Math.sin(time * (.7 + .13 * i) + phase + i * 1.9) + .5 * Math.sin(time * 1.9 + phase * 3 + i)
    out[which] = [out[which][0] + .06 * drift, out[which][1] + .08 * drift, out[which][2] + .04 * drift]
  })
  out.thumb[2] += .05 * Math.sin(time * .83 + phase)
  return out
}

/** The hand on its way to a thing and onto it: it opens over the first part of the weight and closes over the rest,
 *  so the same weight going down lets go. */
export const take = (from: HandShape, open: HandShape, shut: HandShape, weight: number) =>
  weight < .6 ? mixShapes(from, open, ease(weight / .6)) : mixShapes(open, shut, ease((weight - .6) / .4))

/** A shape a little more open than one that holds a thing. */
export const opened = (shut: HandShape) => mixShapes(shut, HAND_SHAPES.flat, .6)

/** A wrist that is not held by any work moves a little. Call after the arm is posed. */
export function loose(self: Person, side: Side, time: number, phase: number, weight: number) {
  if (weight <= 0) return
  const hand = self.bones[`hand${side}`]
  hand.rotateX(.06 * weight * Math.sin(time * .9 + phase))
  hand.rotateZ(.04 * weight * Math.sin(time * .57 + phase * 2))
}

/** A direction in the model's space, read into the joint space of a hand turned by where its fingers and palm face. */
export function inGrip(side: Side, fingers: T.Vector3, palm: T.Vector3) {
  const back = handTurn(side, fingers, palm).invert()
  return { way: (v: T.Vector3) => v.clone().normalize().applyQuaternion(back) }
}

/** Points and directions read into a hand as it is posed now, so a thing is fitted to the angle the wrist really reaches.
 *  Points and directions are given in the person's model space. */
export function fromPose(self: Person, side: Side) {
  const hand = self.bones[`hand${side}`]
  self.model.updateWorldMatrix(true, true)
  const turn = hand.getWorldQuaternion(new T.Quaternion()).invert().multiply(self.model.getWorldQuaternion(new T.Quaternion()))
  return {
    /** From model space into the hand joint's space. */
    turn,
    point: (p: T.Vector3) => hand.worldToLocal(self.model.localToWorld(p.clone())),
    way: (v: T.Vector3) => v.clone().normalize().applyQuaternion(turn),
  }
}
