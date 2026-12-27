// Separate fingers for the clinic, the operating room and the brush works: hand shapes of their own, a hand that
// goes from one shape to the next over a few frames and is never quite still, and a pinch worked out for a thin
// thing. Places are in the hand joint's own space: fingers run down -Y, the thumb is on -Z, and the palm faces -X
// on the right hand and +X on the left.
import * as T from 'three'
import type { Person } from '../people'
import { HAND_SHAPES, mixShapes, rod, type HandShape, type Solid } from '../people/hand'
import type { Side } from '../people/skeleton'

type Bend = [number, number, number]
export const shaped = (index: Bend, middle: Bend, ring: Bend, little: Bend, thumb: HandShape['thumb'], spread = 0): HandShape =>
  ({ index, middle, ring, little, thumb, spread })

export const POSES = {
  // Hanging or lying with nothing to do: each finger its own amount.
  loose: shaped([.24, .36, .2], [.38, .5, .28], [.5, .6, .3], [.56, .66, .34], [.32, -.08, .16, .22], .02),
  // Open to take or leave a thing.
  open: shaped([.06, .12, .06], [.12, .18, .1], [.2, .26, .14], [.24, .3, .16], [.2, .42, .05, .08], .1),
  // Laid on someone: a shoulder, a brow, a head.
  laid: shaped([.1, .16, .1], [.14, .2, .12], [.18, .26, .15], [.24, .32, .18], [.2, .15, .06, .1], .07),
  // Cupped to something round: a cheek, a crown, a knee.
  cupped: shaped([.26, .34, .2], [.3, .4, .24], [.36, .46, .28], [.44, .5, .3], [.3, .28, .1, .18], .1),
  // Palm up or out as something is explained: the first finger straightest.
  offer: shaped([.08, .16, .1], [.22, .3, .16], [.34, .4, .22], [.42, .48, .26], [.12, .3, .08, .12], .14),
  // Waving.
  wave: shaped([.03, .08, .05], [.05, .1, .07], [.1, .15, .1], [.14, .2, .12], [.08, .35, .03, .06], .2),
}
const FINGER = ['index', 'middle', 'ring', 'little'] as const

// How a hand with nothing to do stirs: each finger on its own slow beat.
function stirred(shape: HandShape, side: Side, time: number, amount: number): HandShape {
  if (amount <= 0) return shape
  const s = side === 'L' ? 1.7 : 0
  const out = { ...shape }
  FINGER.forEach((f, i) => {
    const d = amount * .07 * Math.sin(time * (.6 + .11 * i) + s + i * 1.3) * Math.sin(time * 1.21 + s * 2 + i * .7)
    out[f] = [shape[f][0] + d, shape[f][1] + d * 1.3, shape[f][2] + d * .6]
  })
  const t = amount * .05 * Math.sin(time * .53 + s + 2)
  out.thumb = [shape.thumb[0] + t, shape.thumb[1] - t * .5, shape.thumb[2] + t * .6, shape.thumb[3] + t * .6]
  return out
}

/** The fingers of one person: each hand goes towards the shape asked for over a few frames. */
export function fingering(self: Person) {
  const now: Partial<Record<Side, HandShape>> = {}
  return (side: Side, shape: HandShape, time: number, dt: number, stir = 0, rate = 10) => {
    const was = now[side]
    // A jump of the clock (a first frame, coming back into view) takes the shape at once.
    now[side] = !was || dt > .2 ? shape : mixShapes(was, shape, 1 - Math.exp(-rate * dt))
    self.shape(side, stirred(now[side]!, side, time, stir))
  }
}

/** A thin thing between the pads of thumb and first finger, `half` its half thickness there. Returns the shape,
 *  the point the thing passes through and the way from the thumb pad to the finger pad. */
export function pinching(self: Person, side: Side, half: number) {
  const base = shaped([.75, .75, .4], [.8, .95, .5], [1.05, 1.15, .6], [1.2, 1.25, .65], [.95, .05, .3, .45])
  const at = (s: HandShape, f: 'thumb' | 'index') => self.jointsIn(side, f, s)[3].clone()
  const middle = at(base, 'thumb').add(at(base, 'index')).multiplyScalar(.5)
  let shape = base
  // Each pad half a fingertip's thickness off the thing, on its own side of it.
  for (let pass = 0; pass < 3; pass++) {
    const apart = at(shape, 'index').sub(at(shape, 'thumb')).normalize()
    shape = self.fingerTo(side, 'index', middle.clone().addScaledVector(apart, half + .0055), shape)
    shape = self.fingerTo(side, 'thumb', middle.clone().addScaledVector(apart, -half - .0082), shape)
  }
  const a = at(shape, 'thumb'), b = at(shape, 'index')
  return { shape, at: a.clone().add(b).multiplyScalar(.5), apart: b.sub(a).normalize() }
}

/** A fist round a bar lying across the palm, from the thumb side to the little finger, through `through` in the
 *  hand joint's space. The fingers close till they touch it and the thumb comes over them. */
export function fistRound(self: Person, side: Side, through: T.Vector3, radius: number, along = new T.Vector3(0, 0, 1)): HandShape {
  const a = through.clone().addScaledVector(along, -.09), b = through.clone().addScaledVector(along, .09)
  return closeOn(self, side, rod(a, b, radius))
}
export function closeOn(self: Person, side: Side, solid: Solid): HandShape {
  const from = mixShapes(HAND_SHAPES.flat, { ...HAND_SHAPES.wrapThin, thumb: [.55, .45, .05, .1] }, .35)
  const most: HandShape = { ...HAND_SHAPES.wrapThin, thumb: [1.3, .35, .8, .9] }
  return self.wrap(side, solid, { from, most, free: 'wrapThin', gap: .0004 })
}

/** Where a bar of this radius lies in a fist: just past the knuckles and clear of the palm, in the hand joint's space. */
export function barPoint(self: Person, side: Side, radius: number, palm: T.Vector3) {
  const at = self.jointsIn(side, 'middle', 'flat')[0].clone().addScaledVector(palm, .0115 + radius)
  at.y -= .006
  return at
}

/** The fingers closed round a bar that may lie anywhere in the hand (a handle swept about): give its two ends in
 *  the hand joint's space each frame. The shape is worked out again only when the bar has moved in the hand. */
export function barHold(self: Person, side: Side, palm: T.Vector3) {
  const wasA = new T.Vector3(), wasB = new T.Vector3(), thumb = new T.Vector3(), line = new T.Line3()
  let shape: HandShape | null = null
  return (a: T.Vector3, b: T.Vector3, radius: number): HandShape => {
    if (shape && a.distanceTo(wasA) < .006 && b.distanceTo(wasB) < .006) return shape
    wasA.copy(a)
    wasB.copy(b)
    const round = closeOn(self, side, rod(a, b, radius))
    // The thumb comes over the bar on its own side and lies towards the first finger.
    line.set(a, b)
    const on = self.jointsIn(side, 'index', 'flat')[0]
    line.closestPointToPoint(thumb.set(on.x, on.y, on.z - .006), true, thumb)
    thumb.addScaledVector(palm, radius + .01)
    thumb.y -= .008
    return shape = self.fingerTo(side, 'thumb', thumb, round)
  }
}
