// Uncle Keung's finger shapes: how each thing he handles sits in his hand, fingers closed to its real size.
// Places are in the hand joint's own space. Fingers run down -Y, the thumb is on -Z, and the palm faces -X on the
// right hand and +X on the left.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, rod, type HandShape, type FingerName, type Solid, type Person } from '../../../../../components/characters/people'
import type { Side } from '../../../../../components/characters/people/skeleton'

const FINGER: FingerName[] = ['index', 'middle', 'ring', 'little']
/** A hand shape as a row of numbers, so that it moves through the keys of an action like everything else. */
export const row = (s: HandShape): number[] =>
  [...FINGER.flatMap(f => s[f]), ...s.thumb, s.spread, ...FINGER.map(f => s.aside?.[f] ?? 0)]
export const unrow = (r: number[]): HandShape => ({
  index: [r[0], r[1], r[2]], middle: [r[3], r[4], r[5]], ring: [r[6], r[7], r[8]], little: [r[9], r[10], r[11]],
  thumb: [r[12], r[13], r[14], r[15]], spread: r[16], aside: { index: r[17], middle: r[18], ring: r[19], little: r[20] },
})

type Bend = [number, number, number]
const shaped = (index: Bend, middle: Bend, ring: Bend, little: Bend, thumb: HandShape['thumb'], spread = 0): HandShape =>
  ({ index, middle, ring, little, thumb, spread })
const mix = (a: keyof typeof HAND_SHAPES | HandShape, b: keyof typeof HAND_SHAPES | HandShape, t: number) =>
  mixShapes(typeof a === 'string' ? HAND_SHAPES[a] : a, typeof b === 'string' ? HAND_SHAPES[b] : b, t)

export const SHAPES = {
  // Hanging by his side: curled a little, each finger its own amount.
  loose: shaped([.24, .36, .2], [.38, .5, .28], [.5, .6, .3], [.56, .66, .34], [.32, -.08, .16, .22], .02),
  // Open to take or leave a small thing.
  open: shaped([.08, .14, .08], [.14, .2, .1], [.22, .28, .14], [.26, .3, .16], [.2, .42, .06, .1], .1),
  // Palm on the counter: nearly flat, the last joints giving a little onto the wood.
  flat: shaped([.02, .06, .05], [.04, .08, .06], [.04, .1, .08], [.05, .12, .1], [.15, .2, .05, .12], .1),
  // Palm up as he talks: the first finger straightest.
  offer: shaped([.08, .16, .1], [.22, .3, .16], [.34, .4, .22], [.42, .48, .26], [.12, .3, .08, .12], .14),
  // Toward the meter: first finger nearly straight, the others trailing.
  show: shaped([.1, .12, .06], [.6, .75, .4], [.8, .95, .5], [.9, 1.0, .55], [.7, -.05, .3, .35]),
  // Thumb and finger to either side of his chin.
  chin: shaped([.5, .55, .3], [.95, 1.1, .6], [1.15, 1.3, .7], [1.3, 1.35, .7], [1.0, .08, .25, .35]),
  // One hand taken in the other: the right wraps over, the left lies easy in it.
  claspOver: shaped([.5, .7, .42], [.58, .76, .45], [.66, .8, .45], [.72, .82, .45], [.7, .12, .2, .3]),
  claspUnder: shaped([.26, .42, .24], [.36, .5, .28], [.46, .56, .3], [.54, .6, .32], [.34, .1, .12, .18]),
  // Coming up under something round.
  cup: shaped([.3, .42, .25], [.36, .48, .28], [.42, .52, .3], [.48, .56, .32], [.2, .42, .08, .12], .1),
  // Palm to palm as he rubs them.
  rub: shaped([.06, .1, .08], [.1, .14, .1], [.16, .2, .12], [.24, .26, .14], [.2, .22, .08, .12], .03),
}

/** A round flat-ended thing (tin, bottle): from `foot` along `up` (unit) for `tall`. */
const can = (foot: T.Vector3, up: T.Vector3, tall: number, radius: number): Solid => {
  const q = new T.Vector3()
  return p => {
    q.copy(p).sub(foot)
    const y = q.dot(up)
    const out = q.addScaledVector(up, -y).length() - radius, past = Math.max(-y, y - tall)
    return Math.min(Math.max(out, past), 0) + Math.hypot(Math.max(out, 0), Math.max(past, 0))
  }
}

/** A tin or bottle across the right palm, axis along the hand's Z at (x, y): the fingers close round it and the
 *  thumb comes round the other way. */
export function around(actor: Person, x: number, y: number, radius: number): HandShape {
  const solid = rod(new T.Vector3(x, y, -.09), new T.Vector3(x, y, .09), radius)
  const from = { ...HAND_SHAPES.flat, thumb: [.35, .55, 0, 0] as HandShape['thumb'], spread: .05 }
  const most = { ...HAND_SHAPES.wrapThin, thumb: [1.35, .55, .75, .9] as HandShape['thumb'] }
  const shape = actor.wrap('R', solid, { from, most, free: 'wrapThick', gap: .0005 })
  // The thumb's pad on the far side, its joints clear of the tin or glass: the least bent such thumb that touches.
  let best = shape.thumb, score = Infinity
  const off = (p: T.Vector3) => Math.hypot(p.x - x, p.y - y) - radius
  for (let oppose = .3; oppose <= 1.4; oppose += .1) for (let out = -.1; out <= .9; out += .1) for (let bend = 0; bend <= 1; bend += .1) {
    const thumb: HandShape['thumb'] = [oppose, out, bend, bend * .9]
    const [, a, b, tip] = actor.jointsIn('R', 'thumb', { ...shape, thumb })
    // Half the pad's thickness at the tip, a little more higher up.
    const gap = off(tip) - .008
    const into = Math.max(0, .008 - off(a), .008 - off(b), .008 - off(a.clone().lerp(b, .5)), .008 - off(b.clone().lerp(tip, .5)))
    const miss = Math.abs(gap) + into * 8 + .002 * Math.abs(out - .4)
    if (miss < score) { score = miss; best = thumb }
  }
  return { ...shape, thumb: best }
}

// The usual wrap keeps the thumb spread fixed. Let it swing in to brace the rim, keeping
// the rest of the thumb clear of the container and the fingers already curled round it.
function brace(actor: Person, shape: HandShape, solid: Solid, previous?: HandShape['thumb']) {
  const fingers: Solid[] = []
  for (const finger of FINGER) {
    const points = actor.jointsIn('L', finger, shape)
    const length = points[0].distanceTo(points[1])
    for (const [i, scale] of [.28, .26, .23].entries()) {
      fingers.push(rod(points[i], points[i + 1], length * scale))
    }
  }
  // Use the same tapered pad sizes as the shared hand solver.
  const [base, joint] = actor.jointsIn('L', 'thumb', shape)
  const length = base.distanceTo(joint)
  const radii = [.33, .31, .29].map(scale => length * scale)
  const probe = new T.Vector3()
  let best = shape.thumb, cost = Infinity
  const prefer = previous ?? shape.thumb
  function tryPose(thumb: HandShape['thumb']) {
    const points = actor.jointsIn('L', 'thumb', { ...shape, thumb })
    const gap = solid(points[3]) - radii[2] - .0005
    let miss = Math.abs(gap)
    for (let i = 0; i < 4; i++) miss += .0004 * (thumb[i] - prefer[i]) ** 2
    if (miss >= cost) return
    let penalty = 0
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= 4; j++) {
        probe.copy(points[i]).lerp(points[i + 1], j / 4)
        let distance = solid(probe)
        for (const finger of fingers) distance = Math.min(distance, finger(probe))
        penalty = Math.max(penalty, 12 * (radii[i] + .0005 - distance))
        if (miss + penalty >= cost) return
      }
    }
    best = thumb
    cost = miss + penalty
  }
  if (previous) tryPose(previous)
  tryPose(shape.thumb)
  // Start on both sides of the original spread, then refine near the best contact.
  for (const oppose of [.35, .75, 1.15]) for (const out of [-.1, .2, .5, .7]) {
    tryPose([oppose, out, .22, .16])
  }
  const limits = [[0, 1.4], [-.3, .7], [-.1, 1], [0, 1]]
  for (let step = .2; step > .004; step *= .5) {
    for (const [i, [low, high]] of limits.entries()) {
      const start = best
      for (const sign of [-1, 1]) {
        const trial: HandShape['thumb'] = [...start]
        trial[i] = T.MathUtils.clamp(start[i] + sign * step, low, high)
        tryPose(trial)
      }
    }
  }
  return best
}

/** The left hand under the foot of a tin or bottle, from where the thing really is this frame: the fingers come up
 *  round it and stop where they touch. The thing's own Y is its axis; it reaches from y = `foot` to y = `top`.
 *  Returns how near the hand is (0 away, 1 under it) and, when near, the fitted shape. */
export function supporting(
  actor: Person, thing: T.Object3D, foot: number, top: number, radius: number, previous?: HandShape['thumb']
) {
  const hand = actor.bones.handL
  hand.updateWorldMatrix(true, false)
  thing.updateWorldMatrix(true, false)
  const base = hand.worldToLocal(thing.localToWorld(new T.Vector3(0, foot, 0)))
  const up = hand.worldToLocal(thing.localToWorld(new T.Vector3(0, top, 0))).sub(base).normalize()
  const near = 1 - T.MathUtils.smoothstep(base.distanceTo(PALM_L), .05, .13)
  if (near <= 0) return { near, shape: undefined }
  const from = { ...HAND_SHAPES.flat, ...same([-.2, 0, 0]), thumb: [.1, .5, -.1, 0] as HandShape['thumb'], spread: .1 }
  const most = shaped([.9, 1.1, .7], [.95, 1.15, .7], [1.0, 1.2, .7], [1.05, 1.2, .7], [.8, .5, .4, .5])
  const solid = can(base, up, top - foot, radius)
  const shape = actor.wrap('L', solid, { from, most, free: SHAPES.cup, gap: .0005 })
  return { near, shape: { ...shape, thumb: brace(actor, shape, solid, previous) } }
}
const PALM_L = new T.Vector3(.017, -.07, .005)
const same = (b: Bend) => ({ index: b, middle: b, ring: b, little: b })

/** The matchbox lying on the left fingers: they curl round its far end and the thumb comes over its near side. */
export function onFingers(actor: Person, middle: T.Vector3, half: T.Vector3, turned: T.Quaternion, block: (m: T.Vector3, h: T.Vector3, q?: T.Quaternion) => Solid): HandShape {
  const solid = block(middle, half, turned)
  const from = { ...HAND_SHAPES.flat, thumb: [.3, .6, 0, 0] as HandShape['thumb'] }
  const most = shaped([1.1, 1.3, .8], [1.15, 1.35, .8], [1.2, 1.4, .8], [1.25, 1.4, .8], [1.3, .6, .7, .8])
  const shape = actor.wrap('L', solid, { from, most, free: 'wrapThin', gap: .0002 })
  // The thumb's pad on the edge of the box that lies toward it.
  return actor.fingerTo('L', 'thumb', new T.Vector3(middle.x + half.y * .7, middle.y + .006, middle.z - half.z - .006), shape)
}

/** A match between the pads of thumb and first finger. Returns the shape and the point the stick passes through. */
export function pinching(actor: Person) {
  const base = { ...mix('pinch', 'pinch', 0), middle: [.8, .95, .5] as Bend, ring: [1.05, 1.15, .6] as Bend, little: [1.2, 1.25, .65] as Bend }
  const at = (s: HandShape, f: 'thumb' | 'index') => actor.jointsIn('R', f, s)[3].clone()
  const middle = at(base, 'thumb').add(at(base, 'index')).multiplyScalar(.5)
  let shape = base
  // Each pad half a fingertip's thickness off the stick, on its own side of it.
  for (let pass = 0; pass < 3; pass++) {
    const apart = at(shape, 'index').sub(at(shape, 'thumb')).normalize()
    shape = actor.fingerTo('R', 'index', middle.clone().addScaledVector(apart, .0075), shape)
    shape = actor.fingerTo('R', 'thumb', middle.clone().addScaledVector(apart, -.0085), shape)
  }
  return { shape, at: at(shape, 'thumb').add(at(shape, 'index')).multiplyScalar(.5) }
}

/** How a hand with nothing to do stirs: each finger on its own slow beat. */
export function stirred(shape: HandShape, side: Side, time: number, amount: number): HandShape {
  if (amount <= 0) return shape
  const s = side === 'L' ? 1.7 : 0
  const out = { ...shape }
  FINGER.forEach((f, i) => {
    const d = amount * (.06 * Math.sin(time * (.55 + .09 * i) + s + i * 1.3) * Math.sin(time * 1.27 + s * 2 + i * .7))
    out[f] = [shape[f][0] + d, shape[f][1] + d * 1.3, shape[f][2] + d * .6]
  })
  const t = amount * .05 * Math.sin(time * .47 + s + 2)
  out.thumb = [shape.thumb[0] + t, shape.thumb[1] - t * .5, shape.thumb[2] + t * .6, shape.thumb[3] + t * .6]
  return out
}
export { mix }
