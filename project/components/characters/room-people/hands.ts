// Hands that work with things. Two ways in, sharing the pose solver: hands() works on a group's space during a
// body clip (place any point of the hand on a mark, turn a wrist the way a person would, ease the fingers);
// placeHand, handAct, wristAct and sip lay holds given in the person's model space (they face -Z, their right
// hand towards +X) over the clip by weight.
import * as T from 'three'
import type { Person } from '../people'
import { hand, handTurn, holdOf, palmOf } from '../people/pose'
import { rod } from '../people/hand'
import { HAND_SHAPES, change, opened, type HandShape } from './fingers'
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

export type Vec = readonly [number, number, number]
export type Hold = { at: T.Vector3, fingers: T.Vector3, palm: T.Vector3, close: number }
// seconds, grip point, way the fingers point, way the palm faces, how far closed
export type HandKey = readonly [number, Vec, Vec, Vec, number]

export const ease = soft
export const newHold = (): Hold => ({ at: new T.Vector3(), fingers: new T.Vector3(), palm: new T.Vector3(), close: .3 })

const next = new T.Vector3()
// The hold at a time, eased from key to key. A long move lifts a little on the way.
export function holdAt(keys: readonly HandKey[], t: number, out: Hold) {
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++
  const [t0, p0, f0, n0, c0] = keys[i], [t1, p1, f1, n1, c1] = keys[i + 1], s = ease((t - t0) / (t1 - t0))
  out.at.set(...p0)
  const far = out.at.distanceTo(next.set(...p1))
  out.at.lerp(next, s).y += Math.min(.035, far * .14) * Math.sin(Math.PI * s)
  out.fingers.set(...f0).normalize().lerp(next.set(...f1).normalize(), s).normalize()
  out.palm.set(...n0).normalize().lerp(next.set(...n1).normalize(), s).normalize()
  out.close = c0 + (c1 - c0) * s
  return out
}

const PARTS = ['arm', 'elbow', 'hand'] as const
const was = [new T.Quaternion(), new T.Quaternion(), new T.Quaternion()]
const at = new T.Vector3(), turn = new T.Quaternion()

// Lay a hold over the pose the arm has now. flare: how far out the elbow stands, 0 to 1.
// A posed person will do as well as a moving one: only the bones and the model are read.
type Body = Pick<Person, 'bones' | 'model'>
export function placeHand(self: Body, side: Side, hold: Hold, weight: number, flare = .55) {
  if (weight <= .001) return
  const { bones, model } = self
  PARTS.forEach((part, i) => was[i].copy(bones[`${part}${side}`].quaternion))
  model.updateWorldMatrix(true, true)
  model.getWorldQuaternion(turn).multiply(handTurn(side, hold.fingers, hold.palm))
  hand(bones, side, model.localToWorld(at.copy(hold.at)), turn, flare, true)
  if (weight < 1) PARTS.forEach((part, i) => bones[`${part}${side}`].quaternion.slerp(was[i], 1 - weight))
  bones[`hand${side}`].updateWorldMatrix(true, true)
}

// A point by the hollow of the hand, in the space of g: along the fingers and out from the palm (metres).
export function inHand(self: Body, g: T.Object3D, side: Side, out: T.Vector3, along = 0, off = 0) {
  out.copy(holdOf(side)).addScaledVector(palmOf(side), off)
  out.y -= along
  return g.worldToLocal(self.bones[`hand${side}`].localToWorld(out))
}

type Now = { index: number, t: number, travel: number, hold: number, beat: string }
// What a hand does `held` seconds into a beat: set the hold and say how strongly it lies over the clip (0 to 1).
export type Act = (beat: string, side: Side, held: number, hold: number, out: Hold) => number

const from = newHold(), to = newHold()
// The hands through a loop of beats. While the body travels to the next beat each hand moves from what it was
// last doing to what it does next, so nothing starts or stops in one frame. Returns the weight for placeHand.
export function handAct(beats: { name: string, hold: number }[], now: Now, side: Side, act: Act, out: Hold) {
  const before = beats[(now.index + beats.length - 1) % beats.length]
  const s = ease(now.t / Math.max(.01, now.travel))
  const b = act(now.beat, side, Math.max(0, now.t - now.travel), now.hold, to)
  const a = s < 1 ? act(before.name, side, before.hold, before.hold, from) : 0
  const one = a <= 0 ? to : b <= 0 ? from : null
  if (one) {
    out.at.copy(one.at)
    out.fingers.copy(one.fingers).normalize()
    out.palm.copy(one.palm).normalize()
    out.close = one.close
  } else {
    const far = from.at.distanceTo(to.at)
    out.at.lerpVectors(from.at, to.at, s).y += Math.min(.05, far * .16) * Math.sin(Math.PI * s)
    out.fingers.copy(from.fingers).normalize().lerp(next.copy(to.fingers).normalize(), s).normalize()
    out.palm.copy(from.palm).normalize().lerp(next.copy(to.palm).normalize(), s).normalize()
    out.close = from.close + (to.close - from.close) * s
  }
  return a + (b - a) * s
}

// Set a hold in one line.
export function set(out: Hold, at: Vec, fingers: Vec, palm: Vec, close: number) {
  out.at.set(...at)
  out.fingers.set(...fingers)
  out.palm.set(...palm)
  out.close = close
}

const turned = newHold()
// Turn a wrist where the hand already is: the way the fingers point and the palm faces, by weight. Nothing moves
// but the arm round the hand, so it can go over any clip.
export function turnHand(self: Person, side: Side, fingers: Vec, palm: Vec, weight: number, flare = .55) {
  if (weight <= .001) return
  self.model.updateMatrixWorld(true)
  self.model.worldToLocal(self.bones[`hand${side}`].localToWorld(turned.at.copy(holdOf(side))))
  turned.fingers.set(...fingers).normalize()
  turned.palm.set(...palm).normalize()
  placeHand(self, side, turned, weight, flare)
}

// Turns of the wrist through a loop of beats, eased from one beat's to the next as the body travels. of gives a
// beat's turn for a side, or nothing to leave the wrist as the arm carries it.
export type Wrist = readonly [Vec, Vec, number]
export function wristAct(beats: { name: string }[], now: Now, self: Person, side: Side, of: (beat: string, side: Side) => Wrist | undefined, flare = .55) {
  const a = of(beats[(now.index + beats.length - 1) % beats.length].name, side), b = of(now.beat, side)
  const s = ease(now.t / Math.max(.01, now.travel))
  const one = a ?? b, two = b ?? a
  if (!one || !two) return 0
  const mix = (x: Vec, y: Vec): Vec => [x[0] + (y[0] - x[0]) * s, x[1] + (y[1] - x[1]) * s, x[2] + (y[2] - x[2]) * s]
  const weight = (a ? a[2] : 0) + ((b ? b[2] : 0) - (a ? a[2] : 0)) * s
  turnHand(self, side, mix(one[0], two[0]), mix(one[1], two[1]), weight, flare)
  return weight
}

// A drink with the right hand: round the cup from its side with the thumb up, up to the lips, tipped and back.
// d is how far along (people/mug.ts), rest the cup's middle where it stands (in g). Call once the trunk and head
// are posed and before anything reads the hands; it moves the cup too.
export type Sip = { reach: number, lift: number, tip: number, held: boolean, grip: number }
const around = new WeakMap<object, Map<number, HandShape>>()
// The right hand's fingers closed on an upright round thing of this size, standing clear of the palm in the fist.
function cupGrip(self: Person, radius: number, half: number) {
  let kept = around.get(self)
  if (!kept) around.set(self, kept = new Map())
  let shape = kept.get(radius)
  if (shape) return shape
  const middle = holdOf('R').addScaledVector(palmOf('R'), radius - .006)
  const axis = palmOf('R').cross(new T.Vector3(0, -1, 0)).normalize().multiplyScalar(half)
  shape = self.wrap('R', rod(middle.clone().sub(axis), middle.clone().add(axis), radius))
  kept.set(radius, shape)
  return shape
}
const cupHeld = newHold(), lips = new T.Vector3(), middle = new T.Vector3(), upright = new T.Vector3()
const thumb = new T.Vector3(), out = new T.Vector3()
// from: the shape the hand has when it sets out, so the fingers go on from there.
export function sip(self: Person, g: T.Object3D, cup: T.Object3D, rest: T.Vector3, d: Sip, radius: number, half: number, from = HAND_SHAPES.rest) {
  cup.position.copy(rest)
  cup.quaternion.identity()
  if (d.reach <= .001) return
  const angle = .7 * d.tip
  self.bones.head.rotateX(.16 * d.tip)
  self.model.updateMatrixWorld(true)
  // In model space they face -Z: the cup tips its mouth back towards +Z, and its near rim meets the lips.
  self.model.worldToLocal(self.bones.head.localToWorld(lips.set(0, .03, -.122)))
  upright.set(0, Math.cos(angle), Math.sin(angle))
  lips.addScaledVector(upright, -half).add(out.set(0, Math.sin(angle), -Math.cos(angle)).multiplyScalar(radius))
  middle.set(-rest.x, rest.y, -rest.z).lerp(lips, d.lift)
  middle.y += .03 * Math.sin(Math.PI * d.lift)
  cupHeld.fingers.set(-.5 - .25 * d.lift, .1 * d.lift, -.86)
  cupHeld.fingers.addScaledVector(upright, -cupHeld.fingers.dot(upright)).normalize()
  cupHeld.palm.crossVectors(upright, cupHeld.fingers).normalize()
  cupHeld.at.copy(middle).addScaledVector(cupHeld.palm, -radius + .006)
  placeHand(self, 'R', cupHeld, d.reach, .5)
  // Open on the way out, then round it before it leaves the table.
  const holding = cupGrip(self, radius, half)
  self.shape('R', change(change(from, opened(holding), d.reach), holding, d.grip))
  if (!d.held) return
  // From where the hand really is, so it stays in the fingers.
  thumb.copy(holdOf('R')).addScaledVector(palmOf('R'), radius - .006)
  g.worldToLocal(self.bones.handR.localToWorld(cup.position.copy(thumb)))
  cup.quaternion.setFromUnitVectors(thumb.set(0, 1, 0), out.set(-upright.x, upright.y, -upright.z))
}
