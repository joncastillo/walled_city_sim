// Separate fingers: pose one finger, the thumb, or a whole named hand shape. See README.md, "Hands".
import * as T from 'three'
import type { Bones, FingerNumber, Joint, Side } from './skeleton'

export type FingerName = 'index' | 'middle' | 'ring' | 'little'
/** Bends in radians at the knuckle, middle joint and last joint. Zero is the open hand. */
export type FingerBend = [knuckle: number, middle: number, last: number]
/** oppose swings the thumb round in front of the palm, out lifts it away from the first finger, then its two bends. */
export type ThumbBend = [oppose: number, out: number, middle: number, last: number]
export type HandShape = Record<FingerName, FingerBend> & { thumb: ThumbBend, /** Fingers fanned apart (radians at the outer fingers). */ spread: number }
export type HandShapeName = 'flat' | 'rest' | 'pinch' | 'wrapThin' | 'wrapThick' | 'flatCarry' | 'point' | 'bowl'

const NUMBER: Record<FingerName, FingerNumber> = { index: 1, middle: 2, ring: 3, little: 4 }
export const FINGERS = Object.keys(NUMBER) as FingerName[]
// How far each finger moves when the hand fans: away from the middle of the hand.
const FAN: Record<FingerName, number> = { index: -1, middle: -.3, ring: .35, little: 1 }
// A whole finger closed by one number: 1 is a fist.
const FIST: FingerBend = [1.45, 1.75, 1]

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
  return { index: mix(a.index, b.index), middle: mix(a.middle, b.middle), ring: mix(a.ring, b.ring), little: mix(a.little, b.little),
    thumb: mix(a.thumb, b.thumb), spread: a.spread + (b.spread - a.spread) * t }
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
        const to = typeof name === 'string' ? HAND_SHAPES[name] : name
        const mean = FINGERS.reduce((sum, f) => sum + to[f][0] + to[f][1], 0) / 4 / (FIST[0] + FIST[1]) * amount
        bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], mean * 1.15)
        bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], mean * 1.5)
        return
      }
      const a = typeof from === 'string' ? HAND_SHAPES[from] : from, b = typeof name === 'string' ? HAND_SHAPES[name] : name
      const pose = amount >= 1 ? b : mixShapes(a, b, amount)
      for (const part of ['grip', 'tips', 'thumb'] as const) bones[`${part}${side}`].quaternion.copy(none)
      for (const which of FINGERS) finger(side, which, pose[which], pose.spread * FAN[which])
      thumb(side, pose.thumb)
    },
    /** The world place of a fingertip (the pad, a little to the palm side), for putting a pinched thing there. */
    tip(side: Side, which: FingerName | 'thumb', out: T.Vector3) {
      const last = which === 'thumb' ? joint(`thumb2${side}`) : joint(`ends${NUMBER[which]}${side}`)
      if (!ready) return bones[`tips${side}`].getWorldPosition(out)
      last.updateWorldMatrix(true, false)
      return last.localToWorld(out.copy(last.position).multiplyScalar(.85))
    },
  }
}
