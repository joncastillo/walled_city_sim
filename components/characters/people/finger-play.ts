// What the fingers of one person do over time (hand.ts has the shapes): they move to a new shape over a few
// frames, an idle hand is never quite still, and a thing pinched or a sip taken has a place to go.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '.'
import { FINGERS } from './hand'
import { lay } from './hand-track'
import { holdOf, palmOf } from './pose'
import type { Side } from './skeleton'

const bend = (by: number, x: readonly number[]) => [x[0] * by, x[1] * by, x[2] * by] as [number, number, number]

/** A hand with nothing to do: curled a little, each finger on its own slow time. curl 1 is HAND_SHAPES.rest. */
export function idle(time: number, side: Side, curl = 1): HandShape {
  const phase = side === 'L' ? 0 : 2.6, rest = HAND_SHAPES.rest
  const one = (x: number[], i: number) => bend(curl * (1 + .16 * Math.sin(time * (.6 + .17 * i) + phase + 1.9 * i)), x)
  const [oppose, out, middle, last] = rest.thumb
  return { index: one(rest.index, 0), middle: one(rest.middle, 1), ring: one(rest.ring, 2), little: one(rest.little, 3),
    thumb: [oppose * (1 + .2 * Math.sin(time * .53 + phase)), out, middle * curl, last * curl], spread: .02 * Math.sin(time * .4 + phase) }
}

// hand.ts mirrors the four fingers' bends between the hands but not the thumb, nor the fan of the fingers: a left
// hand posed from it holds its thumb away from what it should meet. So every shape here is made for the right
// hand, everything is measured on the right hand, and the left is its mirror image.
export const mirrored = (at: T.Vector3, side: Side) => side === 'L' ? at.setX(-at.x) : at

const kept = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
/** Pose a hand in a shape made for the right hand. */
export function poseHand(self: Person, side: Side, shape: HandShape) {
  if (side === 'R') return self.shape('R', shape)
  const aside: HandShape['aside'] = {}
  for (const f of FINGERS) aside[f] = -(shape.aside?.[f] ?? 0)
  self.shape('L', { ...shape, spread: -shape.spread, aside })
  if (!self.bones.thumb0R) return
  const right = ([0, 1, 2] as const).map(i => self.bones[`thumb${i}R`])
  right.forEach((joint, i) => kept[i].copy(joint.quaternion))
  self.thumb('R', shape.thumb)
  right.forEach((joint, i) => {
    const q = joint.quaternion
    self.bones[`thumb${i as 0 | 1 | 2}L`].quaternion.set(q.x, -q.y, -q.z, q.w)
    q.copy(kept[i])
  })
}

/** Keeps each hand's shape and eases it towards what is asked, so no finger jumps from one hold to another. */
export function fingerPlay(self: Person) {
  const now: Partial<Record<Side, HandShape>> = {}
  return (side: Side, target: HandShape, dt: number, rate = 14) => {
    const was = now[side]
    now[side] = was && dt < .4 ? mixShapes(was, target, 1 - Math.exp(-rate * dt)) : target
    poseHand(self, side, now[side]!)
  }
}

/** Thumb and first fingertip brought together: the shape, and where they meet in the hand joint's own space. */
export function pinchOf(self: Person, side: Side, from: HandShape = HAND_SHAPES.pinch) {
  const thumb = self.jointsIn('R', 'thumb', from)[3]
  const shape = self.fingerTo('R', 'index', thumb, from)
  return { shape, at: mirrored(self.jointsIn('R', 'index', shape)[3].lerp(thumb, .5), side) }
}

const down = new T.Vector3(0, -1, 0)
/** The turn of the right hand (in the model's space) that lays its knuckle line along axis, thumb end first, with
 *  its palm towards palm: for a thing held upright in the fist, such as a cup or a fan. */
export function turnRound(self: Person, axis: T.Vector3, palm: T.Vector3, out = new T.Quaternion()) {
  const frame = (along: T.Vector3, facing: T.Vector3) => {
    const y = along.clone().normalize(), x = facing.clone().projectOnPlane(y).normalize()
    return new T.Matrix4().makeBasis(x, y, x.clone().cross(y))
  }
  return out.setFromRotationMatrix(frame(axis, palm).multiply(frame(self.curl.R, palmOf('R')).transpose()))
}

/** Bring a point of the hand, given in the hand joint's own space, to a place in the model's space with the hand
 *  turned as given. weight 0 leaves the arm as the clip has it. Call after the clip has posed the arms. */
export function placeHand(self: Person, side: Side, point: T.Vector3, at: T.Vector3, turn: T.Quaternion, weight: number, flare = .7) {
  if (weight <= 0) return
  const grip = holdOf(side).sub(point).applyQuaternion(turn).add(at)
  lay(self.bones, side, { w: weight, at: grip, fingers: down.clone().applyQuaternion(turn), palm: palmOf(side).applyQuaternion(turn), curl: 0, flare }, self.model)
  self.bones[`hand${side}`].updateWorldMatrix(true, true)
}

/** Where a point of the hand joint's own space is now, and how the hand is turned, in the model's space. */
export const inModel = (self: Person, side: Side, point: T.Vector3, out: T.Vector3) =>
  self.model.worldToLocal(self.bones[`hand${side}`].localToWorld(out.copy(point)))
export const turnOf = (self: Person, side: Side, out: T.Quaternion) => {
  self.bones[`hand${side}`].getWorldQuaternion(out)
  return out.premultiply(self.model.getWorldQuaternion(new T.Quaternion()).invert())
}

/** Where the lips are on this face, from the vertices that open them, in the head's own space. */
export function lipsOf(self: Person) {
  const lips = new T.Vector3(0, .02, -.11), part = new T.Vector3()
  self.model.updateMatrixWorld(true)
  self.model.traverse(o => {
    const mesh = o as T.SkinnedMesh, i = mesh.morphTargetDictionary?.aa
    if (i === undefined || !mesh.isSkinnedMesh) return
    mesh.skeleton.update()
    const moved = mesh.geometry.morphAttributes.position![i]!, sum = new T.Vector3()
    let all = 0
    for (let v = 0; v < moved.count; v++) {
      const by = part.fromBufferAttribute(moved, v).length() ** 2
      if (!by) continue
      sum.addScaledVector(mesh.getVertexPosition(v, part).applyMatrix4(mesh.matrixWorld), by)
      all += by
    }
    if (all) lips.copy(self.bones.head.worldToLocal(sum.divideScalar(all)))
  })
  return lips
}
