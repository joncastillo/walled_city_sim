// Separate fingers: pose one finger, the thumb, or a whole named hand shape. See README.md, "Hands".
import * as T from 'three'
import type { Bones, FingerNumber, Joint, Side } from './skeleton'

export type FingerName = 'index' | 'middle' | 'ring' | 'little'
/** Bends in radians at the knuckle, middle joint and last joint. Zero is the open hand. */
export type FingerBend = [knuckle: number, middle: number, last: number]
/** oppose swings the thumb round in front of the palm, out lifts it away from the first finger, then its two bends. */
export type ThumbBend = [oppose: number, out: number, middle: number, last: number]
export type HandShape = Record<FingerName, FingerBend> & {
  thumb: ThumbBend,
  /** Fingers fanned apart (radians at the outer fingers). */
  spread: number,
  /** Turn about the palm normal in an insert shot, in radians. */
  pinchYaw?: number,
  /** One finger turned sideways on its own, away from the thumb (radians), on top of the fan. */
  aside?: Partial<Record<FingerName, number>>,
}
export type HandShapeName = 'flat' | 'rest' | 'pinch' | 'wrapThin' | 'wrapThick' | 'flatCarry' | 'point' | 'bowl'

const NUMBER: Record<FingerName, FingerNumber> = { index: 1, middle: 2, ring: 3, little: 4 }
export const FINGERS = Object.keys(NUMBER) as FingerName[]
// How far each finger moves when the hand fans: away from the middle of the hand.
const FAN: Record<FingerName, number> = { index: -1, middle: -.3, ring: .35, little: 1 }
// A whole finger closed by one number: 1 is a fist.
const FIST: FingerBend = [1.45, 1.75, 1]
// How far a finger closes between one test for touch and the next (radians).
const STEP = .03

const same = (bend: FingerBend): Pick<HandShape, FingerName> => ({ index: bend, middle: bend, ring: bend, little: bend })
export const HAND_SHAPES: Record<HandShapeName, HandShape> = {
  // The open hand as modelled.
  flat: { ...same([0, 0, 0]), thumb: [0, 0, 0, 0], spread: 0 },
  // A hand with nothing to do: fingers a little curled, more towards the little finger.
  rest: { index: [.3, .4, .22], middle: [.42, .5, .28], ring: [.52, .56, .3], little: [.6, .6, .32], thumb: [.3, -.1, .15, .2], spread: 0 },
  // Thumb tip to first fingertip, as on a needle, a banknote or a match. The other fingers curl out of the way.
  pinch: { index: [.85, .8, .4], middle: [1.0, 1.05, .55], ring: [1.15, 1.15, .6], little: [1.25, 1.2, .6], thumb: [.95, .05, .3, .45], spread: 0 },
  // Round a thin handle (a knife, a comb, a broom, about 2 to 3 cm): a fist with the thumb lapped over the fingers.
  wrapThin: { index: [1.25, 1.55, .9], middle: [1.3, 1.6, .9], ring: [1.35, 1.6, .9], little: [1.4, 1.6, .9], thumb: [1.0, -.25, .55, .7], spread: 0 },
  // Round a glass, bottle or pole of 6 to 7 cm: fingers in an open curve and the thumb opposite them.
  wrapThick: { index: [.7, .8, .5], middle: [.75, .85, .5], ring: [.8, .85, .5], little: [.85, .85, .5], thumb: [1.05, .3, .15, .35], spread: .05 },
  // A tray, parcel or folded cloth lying on the palm: fingers nearly flat and together, thumb out to steady the edge.
  flatCarry: { index: [.08, .12, .08], middle: [.1, .14, .1], ring: [.12, .16, .1], little: [.16, .2, .12], thumb: [.15, .45, .05, .1], spread: .04 },
  // First finger out, the rest in a fist with the thumb across them.
  point: { index: [.05, .06, .03], middle: [1.4, 1.7, .95], ring: [1.45, 1.7, .95], little: [1.5, 1.7, .95], thumb: [1.0, -.2, .55, .65], spread: 0 },
  // Under a bowl: fingers spread and cupped to its curve, the thumb up towards the rim.
  bowl: { index: [.4, .45, .3], middle: [.45, .5, .32], ring: [.48, .5, .32], little: [.5, .52, .32], thumb: [.55, .5, .1, .2], spread: .2 },
}

/** A shape part way between two others, for opening and closing a hand over time. */
export function mixShapes(a: HandShape, b: HandShape, t: number): HandShape {
  const mix = <N extends number[]>(x: N, y: N) => x.map((v, i) => v + (y[i] - v) * t) as N
  const aside: Partial<Record<FingerName, number>> = {}
  for (const f of FINGERS) aside[f] = (a.aside?.[f] ?? 0) + ((b.aside?.[f] ?? 0) - (a.aside?.[f] ?? 0)) * t
  const pinchYaw = T.MathUtils.lerp(a.pinchYaw ?? 0, b.pinchYaw ?? 0, t)
  return { index: mix(a.index, b.index), middle: mix(a.middle, b.middle), ring: mix(a.ring, b.ring), little: mix(a.little, b.little),
    thumb: mix(a.thumb, b.thumb), spread: a.spread + (b.spread - a.spread) * t, aside, pinchYaw }
}

/** How far a point is from the surface of a held thing, in metres and in the hand joint's own space. Negative inside. */
export type Solid = (p: T.Vector3) => number
const q = new T.Vector3(), ab = new T.Vector3()
/** A round bar from a to b: a handle, a pole, a glass (give it the glass's radius). */
export const rod = (a: T.Vector3, b: T.Vector3, radius: number): Solid => p => {
  ab.copy(b).sub(a)
  const t = T.MathUtils.clamp(q.copy(p).sub(a).dot(ab) / ab.lengthSq(), 0, 1)
  return q.copy(a).addScaledVector(ab, t).distanceTo(p) - radius
}
/** A box given by its middle, its half sizes and its turn: a comb, a parcel, a book, a banknote. */
export const block = (middle: T.Vector3, half: T.Vector3, turned = new T.Quaternion()): Solid => {
  const back = turned.clone().invert()
  return p => {
    q.copy(p).sub(middle).applyQuaternion(back)
    const x = Math.abs(q.x) - half.x, y = Math.abs(q.y) - half.y, z = Math.abs(q.z) - half.z
    return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0)
  }
}
/** Several solids as one. */
export const either = (...solids: Solid[]): Solid => p => Math.min(...solids.map(solid => solid(p)))
/** A solid given in the space of an object that is a child of the hand joint, such as the held thing itself. */
export const within = (object: T.Object3D, solid: Solid): Solid => {
  object.updateMatrix()
  const back = object.matrix.clone().invert(), local = new T.Vector3()
  return p => solid(local.copy(p).applyMatrix4(back))
}

const down = new T.Vector3(0, -1, 0), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion(), none = new T.Quaternion()

export function fingersOf(bones: Bones, curl: Record<Side, T.Vector3>) {
  // Rigs made before the fingers were separated have none of these joints.
  const ready = !!bones.grip1L
  const joint = (name: string) => bones[name as Joint]
  const axes = {} as Record<Side, { palm: T.Vector3, flex: T.Vector3 }>
  if (ready) for (const side of ['L', 'R'] as const) {
    // Fingers fold about curl, towards the palm.
    const palm = curl[side].clone().cross(down).normalize()
    const along = joint(`thumb1${side}`).position.clone().normalize()
    // The thumb folds across the palm, towards the root of the little finger.
    const flex = along.clone().cross(curl[side].clone().multiplyScalar(-.75).addScaledVector(palm, .45).addScaledVector(down, .25)).normalize()
    axes[side] = { palm, flex }
  }
  const turnA = new T.Quaternion(), turnB = new T.Quaternion()
  // Where a finger's knuckle, middle joint, last joint and tip are for some bends, in the hand joint's own space,
  // worked out without touching the joints. The thumb gives the three joints past its root, and its tip.
  function chain(side: Side, which: FingerName | 'thumb', bend: number[], spread = 0) {
    const out = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()]
    const { palm, flex } = axes[side], n = which === 'thumb' ? 0 : NUMBER[which]
    const [first, second, third] = which === 'thumb' ? [`thumb0${side}`, `thumb1${side}`, `thumb2${side}`].map(joint)
      : [`grip${n}${side}`, `tips${n}${side}`, `ends${n}${side}`].map(joint)
    if (which === 'thumb') {
      turnA.setFromAxisAngle(up, bend[0]).multiply(turnB.setFromAxisAngle(palm, -bend[1]))
      out[0].copy(second.position).applyQuaternion(turnA).add(first.position)
      turnA.multiply(turnB.setFromAxisAngle(flex, bend[2]))
      out[1].copy(third.position).applyQuaternion(turnA).add(out[0])
      turnA.multiply(turnB.setFromAxisAngle(flex, bend[3]))
      out[2].copy(third.position).multiplyScalar(.5).applyQuaternion(turnA).add(out[1])
      out[3].copy(third.position).multiplyScalar(.9).applyQuaternion(turnA).add(out[1])
      return out
    }
    out[0].copy(first.position)
    turnA.setFromAxisAngle(palm, spread).multiply(turnB.setFromAxisAngle(curl[side], bend[0]))
    out[1].copy(second.position).applyQuaternion(turnA).add(out[0])
    turnA.multiply(turnB.setFromAxisAngle(curl[side], bend[1]))
    out[2].copy(third.position).applyQuaternion(turnA).add(out[1])
    turnA.multiply(turnB.setFromAxisAngle(curl[side], bend[2]))
    out[3].copy(third.position).multiplyScalar(.85).applyQuaternion(turnA).add(out[2])
    return out
  }
  // Half the thickness of each part of a finger, from the length of its first part.
  const thick = (side: Side, which: FingerName | 'thumb') => which === 'thumb'
    ? [.33, .31, .29].map(x => x * joint(`thumb2${side}`).position.length())
    : [.28, .26, .23].map(x => x * joint(`tips${NUMBER[which]}${side}`).position.length())
  const probe = new T.Vector3()
  // Does any part of the finger from the given one outwards press into the thing?
  function meets(solid: Solid, points: T.Vector3[], radius: number[], from: number, gap: number) {
    for (let part = from; part < 3; part++) for (const t of [.3, .55, .8, 1])
      if (solid(probe.copy(points[part]).lerp(points[part + 1], t)) < radius[part] + gap) return true
    return false
  }
  const fanOf = (shape: HandShape, which: FingerName) => shape.spread * FAN[which] + (shape.aside?.[which] ?? 0)
  const named = (shape: HandShapeName | HandShape) => typeof shape === 'string' ? HAND_SHAPES[shape] : shape
  /** Close each finger from one shape towards another until it touches the thing; a finger that meets nothing
   *  takes the free shape. The thumb then closes until it meets the thing or the fingers. Work the shape out
   *  once for each thing and keep it: it is a search, not something for every frame. */
  function wrap(side: Side, solid: Solid, how: { from?: HandShapeName | HandShape, most?: HandShapeName | HandShape, free?: HandShapeName | HandShape, gap?: number } = {}): HandShape {
    const from = named(how.from ?? 'flat'), most = named(how.most ?? 'wrapThin'), free = named(how.free ?? 'rest'), gap = how.gap ?? .001
    if (!ready) return most
    const out: HandShape = { ...mixShapes(from, from, 0), aside: { ...from.aside } }
    const closed: Solid[] = []
    for (const which of FINGERS) {
      const bend = [...from[which]] as FingerBend, radius = thick(side, which), fan = fanOf(from, which)
      let touched = false
      for (let part = 0; part < 3; part++) {
        // A part that already lies against the thing stays, and the parts beyond it go on round.
        if (meets(solid, chain(side, which, bend, fan), radius, part, gap)) { touched = true; continue }
        while (bend[part] < most[which][part]) {
        bend[part] += STEP
        if (!meets(solid, chain(side, which, bend, fan), radius, part, gap)) continue
        // Close in on the angle of touch, so a thing that moves in the hand does not make the finger tick.
        let free = bend[part] - STEP, held = bend[part]
        for (let pass = 0; pass < 5; pass++) {
          bend[part] = (free + held) / 2
          if (meets(solid, chain(side, which, bend, fan), radius, part, gap)) held = bend[part]
          else free = bend[part]
        }
        bend[part] = free
        touched = true
        break
        }
      }
      out[which] = touched ? bend : [...free[which]] as FingerBend
      const [a, b, c, d] = chain(side, which, out[which], fan)
      closed.push(rod(a, b, radius[0]), rod(b, c, radius[1]), rod(c, d, radius[2]))
    }
    // The thumb comes round last, so it lies on the fingers where they have closed over a thin thing.
    const all = either(solid, ...closed), bend = [...from.thumb] as ThumbBend, radius = thick(side, 'thumb')
    for (const [part, i] of [[0, 0], [1, 2], [2, 3]]) while (bend[i] < most.thumb[i]) {
      bend[i] += STEP
      // The root of the thumb is in the palm, so only what is past it can press on anything.
      const from = Math.max(part, 1) - 1
      if (!meets(all, chain(side, 'thumb', bend), radius, from, gap)) continue
      let free = bend[i] - STEP, held = bend[i]
      for (let pass = 0; pass < 5; pass++) {
        bend[i] = (free + held) / 2
        if (meets(all, chain(side, 'thumb', bend), radius, from, gap)) held = bend[i]
        else free = bend[i]
      }
      bend[i] = free
      break
    }
    out.thumb = bend
    return out
  }
  /** Bend one finger so its tip (or the middle of its middle part) comes as near as it can to a point in the hand
   *  joint's own space: a thumb into a ring, a fingertip onto a trigger. Returns the shape with that finger changed. */
  function fingerTo(side: Side, which: FingerName | 'thumb', target: T.Vector3, shape: HandShapeName | HandShape, part: 'tip' | 'middle' = 'tip'): HandShape {
    const start = named(shape)
    if (!ready) return start
    const thumbs = which === 'thumb', fan = thumbs ? 0 : fanOf(start, which)
    // The last joint of a finger follows its middle joint, as it does in a hand.
    const value = thumbs ? [...start.thumb] : [start[which][0], start[which][1], 0]
    const limits = thumbs ? [[0, 1.4], [-.3, .7], [-.1, 1], [-.1, 1]] : [[-.2, 1.5], [0, 1.8], [-.3, .3]]
    const miss = (x: number[]) => {
      const points = thumbs ? chain(side, 'thumb', x) : chain(side, which, [x[0], x[1], x[1] * .62], fan + x[2])
      return (part === 'tip' ? points[3] : probe.copy(points[1]).lerp(points[2], .5)).distanceTo(target)
    }
    let best = miss(value)
    for (let step = .2; step > .004; step *= .6) for (let pass = 0; pass < 6; pass++) for (let i = 0; i < value.length; i++) for (const way of [-1, 1]) {
      const tried = [...value]
      tried[i] = T.MathUtils.clamp(tried[i] + way * step, limits[i][0], limits[i][1])
      const now = miss(tried)
      if (now < best - 1e-6) { best = now; value[i] = tried[i] }
    }
    const out: HandShape = { ...mixShapes(start, start, 0) }
    if (thumbs) out.thumb = value as ThumbBend
    else { out[which] = [value[0], value[1], value[1] * .62]; out.aside = { ...out.aside, [which]: (start.aside?.[which] ?? 0) + value[2] } }
    return out
  }
  const finger = (side: Side, which: FingerName, bend: number | FingerBend, spread = 0) => {
    if (!ready) return
    const n = NUMBER[which], [a, b, c] = typeof bend === 'number' ? FIST.map(x => x * bend) : bend
    joint(`grip${n}${side}`).quaternion.setFromAxisAngle(axes[side].palm, spread).multiply(turn.setFromAxisAngle(curl[side], a))
    joint(`tips${n}${side}`).quaternion.setFromAxisAngle(curl[side], b)
    joint(`ends${n}${side}`).quaternion.setFromAxisAngle(curl[side], c)
  }
  const thumb = (side: Side, [oppose, out, middle, last]: ThumbBend) => {
    if (!ready) return
    const { palm, flex } = axes[side]
    joint(`thumb0${side}`).quaternion.setFromAxisAngle(up, oppose).multiply(turn.setFromAxisAngle(palm, -out))
    joint(`thumb1${side}`).quaternion.setFromAxisAngle(flex, middle)
    joint(`thumb2${side}`).quaternion.setFromAxisAngle(flex, last)
  }
  return {
    ready,
    /** Pose one finger: a number from 0 (open) to 1 (fist) or the three bends, and a turn sideways away from the thumb. */
    finger,
    /** Pose the thumb. */
    thumb,
    /** Pose the whole hand. This is the whole pose: it undoes close(). amount blends from another shape (the open hand by default). */
    shape(side: Side, name: HandShapeName | HandShape, amount = 1, from: HandShapeName | HandShape = 'flat') {
      if (!ready) {
        // The one-piece hand can only close: take the mean bend of the fingers.
        const to = named(name)
        const mean = FINGERS.reduce((sum, f) => sum + to[f][0] + to[f][1], 0) / 4 / (FIST[0] + FIST[1]) * amount
        bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], mean * 1.15)
        bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], mean * 1.5)
        return
      }
      const a = named(from), b = named(name)
      const pose = amount >= 1 ? b : mixShapes(a, b, amount)
      for (const part of ['grip', 'tips', 'thumb'] as const) bones[`${part}${side}`].quaternion.copy(none)
      for (const which of FINGERS) finger(side, which, pose[which], fanOf(pose, which))
      thumb(side, pose.thumb)
    },
    wrap, fingerTo,
    /** Where a finger's knuckle, middle joint, last joint and tip would be in a shape, in the hand joint's own
     *  space (the thumb: its three outer joints and tip). For placing a thing on the fingers before posing them. */
    jointsIn(side: Side, which: FingerName | 'thumb', shape: HandShapeName | HandShape) {
      const pose = named(shape)
      return which === 'thumb' ? chain(side, 'thumb', pose.thumb) : chain(side, which, pose[which], fanOf(pose, which))
    },
    /** The world place of a fingertip as the hand is posed now, for putting a pinched thing there. */
    tip(side: Side, which: FingerName | 'thumb', out: T.Vector3) {
      const last = which === 'thumb' ? joint(`thumb2${side}`) : joint(`ends${NUMBER[which]}${side}`)
      if (!ready) return bones[`tips${side}`].getWorldPosition(out)
      last.updateWorldMatrix(true, false)
      return last.localToWorld(out.copy(last.position).multiplyScalar(which === 'thumb' ? .9 : .85))
    },
  }
}
