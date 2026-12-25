// Putting a hand on a thing: the wrist is turned and the arm moved until the thing lies in the fingers or under the
// palm, then each finger closes until it touches. Everything here works on top of hand.ts and reach().
import * as T from 'three'
import type { Person } from '.'
import { FINGERS, HAND_SHAPES, mixShapes, rod, type HandShape, type Solid } from './hand'
import type { Side } from './skeleton'

/** A relaxed hand, no two fingers alike, stirring a little as time goes on. */
export function loose(seed: number, time = 0): HandShape {
  const out = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.rest, 0)
  FINGERS.forEach((finger, i) => {
    const k = 1 + .22 * Math.sin(seed * 12.9 + i * 4.7) + .09 * Math.sin(time * (.7 + .13 * i) + seed * 3 + i * 1.9)
    out[finger] = out[finger].map(v => v * k) as HandShape['index']
  })
  out.thumb[2] += .06 * Math.sin(time * .53 + seed)
  out.spread = .025 * Math.sin(seed * 7.1)
  return out
}
export function idle(self: Person, side: Side, seed: number, time = 0, amount = 1) {
  self.shape(side, loose(seed + (side === 'L' ? 0 : 2.3), time), amount)
}

/** The pinch with the thumb and first fingertip this far apart, for taking a thing of that width. */
export function pinch(self: Person, side: Side, width: number): HandShape {
  self.model.updateMatrixWorld(true)
  const scale = self.bones[`hand${side}`].getWorldScale(new T.Vector3()).x
  const index = self.jointsIn(side, 'index', HAND_SHAPES.pinch)[3], thumb = self.jointsIn(side, 'thumb', HAND_SHAPES.pinch)[3]
  const apart = thumb.sub(index).normalize().multiplyScalar(width / scale)
  return self.fingerTo(side, 'thumb', index.clone().add(apart), HAND_SHAPES.pinch)
}
/** Where a thing pinched in that shape sits, in the hand joint's space. */
export function between(self: Person, side: Side, shape: HandShape) {
  return self.jointsIn(side, 'index', shape)[3].add(self.jointsIn(side, 'thumb', shape)[3]).multiplyScalar(.5)
}

const down = new T.Vector3(0, -1, 0)
// The palm's own frame in the hand joint's space: the middle of the knuckles, the way the palm faces and the way the
// fingers point.
function palmOf(self: Person, side: Side) {
  const knuckles = new T.Vector3()
  for (const finger of FINGERS) knuckles.addScaledVector(self.jointsIn(side, finger, 'flat')[0], .25)
  const curl = self.curl[side].clone().normalize(), faces = curl.clone().cross(down).normalize()
  return { knuckles, curl, faces, fingers: faces.clone().cross(curl).normalize() }
}

/** Where a round thing of this radius lies in the curled fingers, in the hand joint's space, and along what. */
export function cradle(self: Person, side: Side, radius: number) {
  const { knuckles, curl, faces } = palmOf(self, side)
  return { at: knuckles.addScaledVector(faces, radius + .015).addScaledVector(down, -.004), along: curl }
}

/** The solid of a bar of this radius lying in the cradle. */
export function barIn(self: Person, side: Side, radius: number, length = .16): Solid {
  const { at, along } = cradle(self, side, radius)
  return rod(at.clone().addScaledVector(along, -length / 2), at.clone().addScaledVector(along, length / 2), radius)
}

const was = new T.Quaternion(), turned = new T.Quaternion(), parent = new T.Quaternion(), twist = new T.Quaternion()
const Y = new T.Vector3(0, 1, 0), aim = new T.Vector3(), seen = new T.Vector3()

// Give the hand a turn in the world. Half of what rolls about the forearm goes to the forearm, as in an arm, and no
// wrist goes further than it can. Returns how far the wrist was asked to go.
function turnHand(self: Person, side: Side, world: T.Quaternion) {
  const hand = self.bones[`hand${side}`], fore = self.bones[`elbow${side}`]
  fore.getWorldQuaternion(parent).invert()
  was.copy(parent).multiply(world)
  const roll = 2 * Math.atan2(was.y, was.w)
  const wrapped = Math.atan2(Math.sin(roll), Math.cos(roll))
  fore.quaternion.multiply(twist.setFromAxisAngle(Y, T.MathUtils.clamp(wrapped * .5, -1, 1)))
  fore.updateWorldMatrix(false, true)
  fore.getWorldQuaternion(parent).invert()
  hand.quaternion.copy(parent).multiply(world)
  const angle = 2 * Math.acos(Math.min(1, Math.abs(hand.quaternion.w)))
  if (angle > 1.5) hand.quaternion.slerp(turned.identity(), 1 - 1.5 / angle)
  hand.updateWorldMatrix(false, true)
  return angle + Math.abs(wrapped) * .25
}

// Move the arm until the point `held` of the hand lies on `point`, with the wrist turned as `orient` asks. Where
// the pose does not say where the elbow goes, it takes the place that asks least of the wrist.
function bring(self: Person, side: Side, held: T.Vector3, point: T.Vector3, orient: (natural: T.Quaternion) => T.Quaternion, elbow?: T.Vector3) {
  const hand = self.bones[`hand${side}`], out = side === 'L' ? -1 : 1
  const run = (pole?: T.Vector3) => {
    const target = aim.copy(point)
    let strain = 0
    for (let pass = 0; pass < 8; pass++) {
      hand.quaternion.identity()
      self.reach(side, target, pole)
      hand.updateWorldMatrix(true, false)
      strain = turnHand(self, side, orient(hand.getWorldQuaternion(new T.Quaternion())))
      target.add(seen.copy(point).sub(hand.localToWorld(held.clone())).multiplyScalar(.8))
    }
    // A hand that cannot get there, and an elbow raised like a wing, count against a pose too.
    return strain + seen.copy(point).distanceTo(hand.localToWorld(held.clone())) * 20 + (pole ? Math.max(0, pole.y + .3) * .5 : 0)
  }
  if (elbow) { run(elbow); return }
  let best: T.Vector3 | undefined, least = Infinity
  for (const [x, y, z] of [[.45, -1, .25], [.15, -1, .3], [1, -1, .1], [1, -.4, .2], [-.2, -1, .2], [.6, -.6, .8]]) {
    const pole = new T.Vector3(x * out, y, z), strain = run(pole)
    if (strain < least) { least = strain; best = pole }
  }
  run(best)
}

/** Take hold of a bar (a rope, a handle, iron stock) lying along `axis` through `point`, both in the world. The thumb
 *  ends up at the `axis` end of the fist. `palm` is the way the palm should face, if it matters. Returns the shape, to keep or to open and close from. */
export function clasp(self: Person, side: Side, point: T.Vector3, axis: T.Vector3, radius: number,
  how: { palm?: T.Vector3, elbow?: T.Vector3, most?: HandShape } = {}): HandShape {
  const { at, along } = cradle(self, side, radius), { faces } = palmOf(self, side)
  self.model.updateMatrixWorld(true)
  bring(self, side, at, point, natural => {
    const want = axis.clone().normalize()
    // The end of the fist the first finger is at.
    const thumbward = self.jointsIn(side, 'index', 'flat')[0].sub(self.jointsIn(side, 'little', 'flat')[0])
    const lies = along.clone().multiplyScalar(Math.sign(along.dot(thumbward))).applyQuaternion(natural)
    const out = new T.Quaternion().setFromUnitVectors(lies, want).multiply(natural)
    if (how.palm) {
      const now = faces.clone().applyQuaternion(out).projectOnPlane(want).normalize()
      const then = how.palm.clone().projectOnPlane(want).normalize()
      out.premultiply(twist.setFromAxisAngle(want, Math.atan2(now.clone().cross(then).dot(want), now.dot(then))))
    }
    return out
  }, how.elbow)
  const shape = self.wrap(side, barIn(self, side, radius), { most: how.most ?? HAND_SHAPES.wrapThin })
  self.shape(side, shape)
  return shape
}

/** Lay the palm on a surface at `point` (in the world), facing against `normal`, the fingers pointing `way`.
 *  `solid`, given in the world, is what the fingers may close down on; without it they keep `shape`. */
export function lay(self: Person, side: Side, point: T.Vector3, normal: T.Vector3, way: T.Vector3,
  how: { shape?: HandShape, solid?: Solid, elbow?: T.Vector3 } = {}): HandShape {
  const { knuckles, faces, fingers } = palmOf(self, side)
  const basis = (f: T.Vector3, p: T.Vector3) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f, p, f.clone().cross(p)))
  const n = normal.clone().normalize(), f = way.clone().projectOnPlane(n).normalize()
  const own = fingers.clone().projectOnPlane(faces).normalize()
  const turn = basis(f, n.clone().negate()).multiply(basis(own, faces).invert())
  self.model.updateMatrixWorld(true)
  const scale = self.bones[`hand${side}`].getWorldScale(new T.Vector3()).x
  // The heel and pads of the hand stand this far off the bones.
  const held = knuckles.clone().multiplyScalar(.75).addScaledVector(faces, .017 / scale)
  bring(self, side, held, point, () => turn, how.elbow)
  let shape = how.shape ?? mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .3)
  if (how.solid) {
    const hand = self.bones[`hand${side}`], solid = how.solid, p = new T.Vector3()
    shape = self.wrap(side, q => solid(hand.localToWorld(p.copy(q))), { most: HAND_SHAPES.wrapThick, free: shape })
  }
  self.shape(side, shape)
  return shape
}

/** A ball as a solid, for lay(). */
export const ball = (middle: T.Vector3, radius: number): Solid => p => p.distanceTo(middle) - radius
/** An upright drum as a solid: its foot, radius and height. */
export const drumSolid = (foot: T.Vector3, radius: number, height: number): Solid => p => {
  const out = Math.hypot(p.x - foot.x, p.z - foot.z) - radius, up = Math.abs(p.y - foot.y - height / 2) - height / 2
  return Math.hypot(Math.max(out, 0), Math.max(up, 0)) + Math.min(Math.max(out, up), 0)
}
