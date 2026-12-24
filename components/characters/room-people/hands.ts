// Hands placed for work: where the hollow of the hand is, which way the fingers point and the palm faces, all in
// the person's model space (they face -Z, their right hand towards +X). Laid over the clip by weight.
import * as T from 'three'
import type { Person } from '../people'
import { hand, handTurn, holdOf, palmOf } from '../people/pose'
import type { Side } from '../people/skeleton'

export type Vec = readonly [number, number, number]
export type Hold = { at: T.Vector3, fingers: T.Vector3, palm: T.Vector3, close: number }
// seconds, grip point, way the fingers point, way the palm faces, how far closed
export type HandKey = readonly [number, Vec, Vec, Vec, number]

export const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * c * (c * (c * 6 - 15) + 10) }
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
export function placeHand(self: Person, side: Side, hold: Hold, weight: number, flare = .55) {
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
export function inHand(self: Person, g: T.Object3D, side: Side, out: T.Vector3, along = 0, off = 0) {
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
