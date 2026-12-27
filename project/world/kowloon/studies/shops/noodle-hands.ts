// The noodle workshop's fingers: the shapes their three people make, and a track of them for each hand over the day.
import type * as T from 'three'
import { FINGERS, HAND_SHAPES, mixShapes, type FingerBend, type HandShape } from '../../../../components/characters/people/hand'
import type { Side } from '../../../../components/characters/people/skeleton'
import { ease } from '../../../../components/characters/people/pose'

const shape = (index: FingerBend, middle: FingerBend, ring: FingerBend, little: FingerBend, thumb: HandShape['thumb'], spread = 0): HandShape =>
  ({ index, middle, ring, little, thumb, spread })

export const SHAPES = {
  rest: HAND_SHAPES.rest,
  // Hanging by the side: looser than at work.
  loose: shape([.2, .32, .18], [.32, .42, .22], [.44, .5, .26], [.52, .55, .28], [.2, 0, .1, .15]),
  // Opened on the way to a thing.
  take: shape([.1, .15, .1], [.12, .18, .1], [.18, .22, .12], [.22, .25, .14], [.25, .4, 0, .05], .18),
  // Round the side of a soft nest of noodles, the fingers in among the strands.
  nest: shape([.42, .62, .42], [.5, .66, .42], [.55, .7, .42], [.55, .68, .4], [.75, .3, .2, .3], .14),
  // Along the sides of a tied parcel, nearly flat, the thumb over its top edge.
  parcel: shape([.22, .3, .2], [.25, .34, .2], [.28, .38, .22], [.3, .4, .24], [.7, .3, .2, .25], .05),
  // Fingertips on paper or a knot.
  press: shape([.28, .3, .15], [.42, .45, .2], [.65, .7, .35], [.75, .75, .38], [.45, .15, .1, .15]),
  pinch: HAND_SHAPES.pinch,
  // A flat hand: patting, wiping down cloth.
  flat: shape([.05, .1, .06], [.07, .12, .08], [.1, .14, .08], [.14, .18, .1], [.15, .25, .05, .08], .06),
  // Under a tray's end.
  under: HAND_SHAPES.flatCarry,
  // Palm up with a little thing in it.
  offer: HAND_SHAPES.bowl,
  // A cigarette between the first two fingers.
  smoke: shape([.2, .22, .1], [.3, .32, .16], [1.05, 1.2, .65], [1.15, 1.3, .7], [.6, 0, .25, .3], -.03),
  // Fingers hooked: over a table's edge, or up through a hank of strands.
  hook: shape([.4, 1.05, .7], [.45, 1.12, .72], [.52, 1.15, .72], [.6, 1.15, .7], [.45, .1, .2, .25]),
  // One finger out to prod.
  poke: shape([.12, .16, .08], [1.2, 1.5, .85], [1.3, 1.55, .85], [1.35, 1.55, .85], [.9, -.15, .4, .5]),
  // Spread wide in a stretch or a wave.
  wide: shape([0, .04, .02], [.02, .05, .03], [.04, .07, .04], [.05, .1, .05], [0, .5, 0, 0], .24),
  // One hand holding the other.
  clasp: shape([.6, .8, .5], [.68, .86, .52], [.74, .9, .52], [.78, .9, .5], [.55, .05, .2, .25]),
  // A fistful of cloth between thumb and fingers.
  cloth: shape([.95, 1.15, .65], [1.05, 1.3, .7], [1.15, 1.35, .7], [1.2, 1.35, .7], [1.0, -.05, .35, .45]),
  // Closing on a small soft lump, and squeezing it.
  hold: shape([.55, .7, .4], [.65, .75, .42], [.75, .8, .45], [.8, .85, .45], [.85, .2, .2, .35]),
  squeeze: shape([.9, 1.05, .6], [1.0, 1.15, .62], [1.1, 1.2, .62], [1.15, 1.2, .6], [1.05, .05, .35, .5]),
} satisfies Record<string, HandShape>
export type ShapeName = keyof typeof SHAPES

// From this moment the hand goes over to a shape, taking so many seconds over it.
export type FingerKey = [from: number, shape: ShapeName, over?: number]

const PHASE: Record<string, number> = { index: 0, middle: 1.3, ring: 2.1, little: 3.4 }

export type Fingered = {
  jointsIn(side: Side, finger: 'thumb' | 'index', shape: HandShape): T.Vector3[]
  fingerTo(side: Side, finger: 'thumb' | 'index', target: T.Vector3, shape: HandShape): HandShape
}
export type Shapes = Record<ShapeName, HandShape>

// Thumbs differ in length and set from hand to hand, so the shapes that pinch are closed on each hand in turn:
// thumb and first finger bent towards each other until their tips meet.
export function shapesFor(who: Fingered, side: Side): Shapes {
  const meet = (base: HandShape) => {
    let shape = base
    for (let pass = 0; pass < 2; pass++) {
      shape = who.fingerTo(side, 'thumb', who.jointsIn(side, 'index', shape)[3], shape)
      shape = who.fingerTo(side, 'index', who.jointsIn(side, 'thumb', shape)[3], shape)
    }
    return shape
  }
  return { ...SHAPES, pinch: meet(SHAPES.pinch), cloth: meet(SHAPES.cloth) }
}

// The hand's shape at t in a loop of keys (sorted by time). clock stirs the fingers a little, each on its own.
export function shapeAt(shapes: Shapes, keys: FingerKey[], t: number, clock: number, side: Side): HandShape {
  let i = keys.length - 1
  for (let k = 0; k < keys.length; k++) if (keys[k][0] <= t) i = k
  const [from, name, over = .3] = keys[i], before = keys[(i + keys.length - 1) % keys.length][1]
  const u = t < from ? 1 : ease((t - from) / over)
  const out = u >= 1 ? mixShapes(shapes[name], shapes[name], 0) : mixShapes(shapes[before], shapes[name], u)
  const own = side === 'L' ? 0 : 2.6
  for (const f of FINGERS) {
    const stir = .045 * Math.sin(clock * (.9 + .17 * PHASE[f]) + PHASE[f] * 2 + own) + .02 * Math.sin(clock * 2.3 + PHASE[f] * 3 + own)
    out[f] = [out[f][0] + stir, out[f][1] + stir * .8, out[f][2] + stir * .4]
  }
  return out
}

export const mixed = (a: HandShape, b: HandShape, t: number) => t <= 0 ? a : mixShapes(a, b, Math.min(1, t))
