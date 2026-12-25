// Fingers for the people in the rooms: idle hands that are never quite still, pinches that close on a thing, and
// the way from one hand shape to the next. Shapes and joints are people/hand.ts.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape } from '../people/hand'
import type { Person } from '../people'
import type { Side } from '../people/skeleton'

export { HAND_SHAPES, mixShapes, type HandShape }
export type Hand = Pick<Person, 'bones' | 'shape' | 'tip' | 'jointsIn' | 'fingerTo' | 'wrap'>

const FOUR = ['index', 'middle', 'ring', 'little'] as const
const copy = (shape: HandShape) => mixShapes(shape, shape, 0)

/** A shape that stirs a little: each finger at its own pace, the far ones more. amount 1 is an idle hand. */
export function alive(shape: HandShape, time: number, phase = 0, amount = 1): HandShape {
  const out = copy(shape)
  FOUR.forEach((name, i) => {
    const stir = amount * (.045 + .012 * i) * (Math.sin(time * (.63 + .17 * i) + phase + i * 1.9) + .45 * Math.sin(time * (1.7 - .2 * i) + phase * 2.3 + i))
    out[name] = [out[name][0] + stir, out[name][1] + stir * .8, out[name][2] + stir * .4]
  })
  out.thumb[2] += .05 * amount * Math.sin(time * .83 + phase)
  return out
}

/** A hand with nothing to do. */
export const idle = (time: number, phase = 0) => alive(HAND_SHAPES.rest, time, phase)

/** The same hold stood open, for coming to a thing and letting it go. */
export function opened(shape: HandShape, by = .55): HandShape {
  const out = mixShapes(shape, HAND_SHAPES.flat, by)
  out.thumb = [shape.thumb[0] * (1 - by * .5), shape.thumb[1] + .25 * by, shape.thumb[2] * (1 - by), shape.thumb[3] * (1 - by)]
  return out
}

/** From one shape to the next by s (0 to 1). A hand that is about to close on something opens on the way. */
export function change(from: HandShape, to: HandShape, s: number, open = 0): HandShape {
  const out = mixShapes(from, to, s)
  return open ? mixShapes(out, HAND_SHAPES.flat, open * Math.sin(Math.PI * Math.min(1, Math.max(0, s)))) : out
}

const made = new WeakMap<object, Map<string, HandShape>>()
/** Thumb and first finger (and, with second, the middle finger beside it) closed on a thing `gap` metres
 *  thick, measured between the middles of the two finger ends. The others curl out of the way. */
export function pinch(self: Hand, side: Side, gap: number, second = false): HandShape {
  let kept = made.get(self)
  if (!kept) made.set(self, kept = new Map())
  const key = side + gap + second
  const known = kept.get(key)
  if (known) return known
  let shape = copy(HAND_SHAPES.pinch)
  if (second) shape.middle = [shape.index[0] + .05, shape.index[1] + .05, shape.index[2]]
  const at = new T.Vector3()
  // The thumb goes towards the finger and the finger towards the thumb, until they are the thing apart.
  for (let pass = 0; pass < 4; pass++) for (const which of ['thumb', 'index'] as const) {
    const other = self.jointsIn(side, which === 'thumb' ? 'index' : 'thumb', shape)[3]
    const own = self.jointsIn(side, which, shape)[3]
    at.subVectors(own, other).setLength(gap).add(other)
    shape = self.fingerTo(side, which, at, shape)
  }
  if (second) shape = self.fingerTo(side, 'middle', self.jointsIn(side, 'index', shape)[3].clone().lerp(self.jointsIn(side, 'middle', shape)[3], .25), shape)
  kept.set(key, shape)
  return shape
}

const a = new T.Vector3(), b = new T.Vector3()
/** Where a thing pinched in a hand is, in the space of g: between the end of the thumb and of the first finger.
 *  Call after the hand has its shape. */
export function pinched(self: Hand, g: T.Object3D, side: Side, out: T.Vector3) {
  self.tip(side, 'thumb', a)
  self.tip(side, 'index', b)
  return g.worldToLocal(out.lerpVectors(a, b, .5))
}
