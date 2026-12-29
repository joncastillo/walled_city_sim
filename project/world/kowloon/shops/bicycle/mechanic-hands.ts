// The cycle mechanic's fingers through his round (mechanic-day.ts). Each hand has a track of shapes: a key is the
// moment the hand is fully in that shape, and it eases from one key to the next, so it opens before it takes a thing
// and closes on it over several frames. Shapes on a thing are fitted to the thing where it is at that moment.
// All positions are in the metres of the crew group.
import * as T from 'three'
import { HAND_SHAPES, mixShapes, type HandShape, type Person, type Solid } from '../../../../components/characters/people'
import { FINGERS } from '../../../../components/characters/people/hand'
import type { Side } from '../../../../components/characters/people/skeleton'
import { ease, handTurn, holdOf, palmOf } from '../../../../components/characters/people/pose'

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

const shape = (index: number[], middle: number[], ring: number[], little: number[], thumb: number[], spread = 0) =>
  ({ index, middle, ring, little, thumb, spread }) as HandShape
export const POSES = {
  // Hanging with nothing to do: each finger curled a little more than the one before.
  rest: HAND_SHAPES.rest,
  // Wound back for a swipe, or up over his head in a stretch: long fingers, a little apart.
  long: shape([.04, .12, .08], [.08, .18, .1], [.14, .24, .14], [.2, .28, .16], [.15, .35, .05, .08], .1),
  wave: shape([.02, .08, .05], [.05, .1, .06], [.1, .14, .08], [.14, .18, .1], [.1, .5, 0, .05], .2),
  // Cupped behind the ear: fingers together and curved, the thumb laid against the first.
  cup: shape([.28, .42, .25], [.34, .48, .28], [.4, .52, .3], [.46, .54, .3], [.15, -.12, .1, .15], -.05),
  // Loose after being shaken out, or trailing across his brow.
  loose: shape([.2, .3, .15], [.34, .42, .22], [.46, .5, .26], [.56, .54, .28], [.25, .05, .1, .15], .03),
  // The thumb behind his belt, the fingers lying outside it.
  hooked: shape([.45, .6, .35], [.6, .7, .4], [.72, .78, .42], [.82, .8, .42], [.05, .42, .05, .05]),
  // Flat hands meeting.
  clap: shape([.04, .06, .04], [.05, .07, .04], [.06, .09, .05], [.08, .12, .06], [.2, .55, 0, .05], .06),
  // Thumb under his chin and the first finger along it.
  chin: shape([.45, .7, .4], [1.0, 1.15, .6], [1.15, 1.25, .65], [1.25, 1.3, .65], [.35, .3, .1, .2]),
}
// The fingers as they close on a thing from open, and the furthest they go.
const OPEN: HandShape = { ...HAND_SHAPES.flat, thumb: [.9, .5, 0, 0], spread: .04 }
const DRAPE: HandShape = { ...HAND_SHAPES.flat, thumb: [.3, .35, 0, 0], spread: .05 }
const OVER: HandShape = shape([.7, .8, .5], [.8, .9, .5], [.95, 1, .55], [1.05, 1.05, .6], [.6, .3, .3, .35])

// What the spoke key is held in: thumb and first finger on its grip, the others shut under it.
export const KEY_PINCH: HandShape = shape([.75, .85, .45], [1.05, 1.25, .7], [1.2, 1.4, .75], [1.3, 1.45, .75], [.95, .05, .3, .4])
// The same closed to the key's grip: thumb and first finger a little under two centimetres apart, joint to joint.
export function keyPinch(self: Person): HandShape {
  const middle = pinchOf(self, 'R', KEY_PINCH)
  const half = self.jointsIn('R', 'index', KEY_PINCH)[3].sub(self.jointsIn('R', 'thumb', KEY_PINCH)[3]).setLength(.009)
  return self.fingerTo('R', 'index', middle.clone().add(half), self.fingerTo('R', 'thumb', middle.clone().sub(half), KEY_PINCH))
}
// A thumb and two fingers on the two faces of a wheel rim.
export const RIM: HandShape = shape([.5, .55, .3], [.55, .6, .32], [.6, .65, .35], [.68, .68, .36], [.9, .25, .2, .3])

type Fit = () => HandShape
export type Track = [number, Fit][]

export type Things = {
  // Solids in the crew's metres, as the things stand now.
  spanner: () => Solid
  rag: () => Solid
  pedal: () => Solid
  rearTyre: Solid
  // The two faces of the rim where the left hand pinches it: the thumb's and the fingers'.
  rim: { thumb: T.Vector3, fingers: T.Vector3 }
}

/** A tyre: its axle's middle (the wheel turns about z), and the two radii. */
export const tyreSolid = (axle: T.Vector3, radius: number, tube: number): Solid => p =>
  Math.hypot(Math.hypot(p.x - axle.x, p.y - axle.y) - radius, p.z - axle.z) - tube

export function mechanicHands(self: Person, crew: T.Group, things: Things) {
  const toCrew = new T.Matrix4(), back = new T.Matrix4(), at = v()
  // The hand joint's own space to the crew's.
  const frame = (side: Side) => {
    self.bones[`hand${side}`].updateWorldMatrix(true, false)
    return toCrew.copy(crew.matrixWorld).invert().multiply(self.bones[`hand${side}`].matrixWorld)
  }
  const inHand = (side: Side, solid: Solid): Solid => {
    const m = frame(side).clone()
    return p => solid(at.copy(p).applyMatrix4(m))
  }
  // Shapes on things are searched for, so each is worked out once, at a moment of the loop when the hand is on the
  // thing (fit, below). Searching every frame instead makes a finger flick between two answers as the thing moves.
  const fitted = new Map<string, HandShape>(), searches: { name: string, at: number, search: () => HandShape }[] = []
  const on = (name: string, at: number, search: () => HandShape): Fit => {
    searches.push({ name, at, search })
    return () => fitted.get(name) ?? POSES.loose
  }
  const wrap = (side: Side, solid: () => Solid, how: { from: HandShape, most?: HandShape, free?: HandShape }) =>
    () => self.wrap(side, inHand(side, solid()), { most: HAND_SHAPES.wrapThin, free: POSES.loose, ...how })
  const is = (pose: HandShape): Fit => () => pose

  // wrap bends the thumb but keeps its starting spread. Bring it in over the index before closing.
  const gathered: HandShape = { ...HAND_SHAPES.flat, thumb: [.9, -.12, 0, 0] }
  const clamp: HandShape = { ...HAND_SHAPES.wrapThin, thumb: [1.25, -.12, .95, .95] }
  const spanner = (side: Side) => wrap(side, things.spanner, { from: gathered, most: clamp, free: clamp })
  const tyre = (side: Side) => wrap(side, () => things.rearTyre, { from: DRAPE, most: OVER, free: POSES.loose })
  const pedal = (side: Side) => wrap(side, things.pedal, { from: DRAPE, most: OVER, free: OVER })
  const rag = (side: Side) => wrap(side, things.rag, { from: OPEN, most: OVER })
  const pinchRim = () => {
    back.copy(frame('L')).invert()
    const thumb = things.rim.thumb.clone().applyMatrix4(back), fingers = things.rim.fingers.clone().applyMatrix4(back)
    const one = self.fingerTo('L', 'thumb', thumb, RIM)
    const two = self.fingerTo('L', 'index', fingers, one)
    return self.fingerTo('L', 'middle', fingers, two)
  }
  // A leg as a solid, for a palm resting on it: the fingers lie round it.
  const limb = (from: 'hipL' | 'hipR', to: 'kneeL' | 'kneeR', radius: number) => () => {
    const a = crew.worldToLocal(self.bones[from].getWorldPosition(v())), b = crew.worldToLocal(self.bones[to].getWorldPosition(v()))
    const ab = b.clone().sub(a), q = v()
    return (p: T.Vector3) => q.copy(a).addScaledVector(ab, T.MathUtils.clamp(q.copy(p).sub(a).dot(ab) / ab.lengthSq(), 0, 1)).distanceTo(p) - radius
  }
  const onLeg = (side: Side) => wrap(side, limb(`hip${side}`, `knee${side}`, .062), { from: DRAPE, most: OVER, free: POSES.loose })

  const held = keyPinch(self)
  // Pushing the wheel with the flat of the other fingers, the key still between thumb and first finger.
  const pushing: HandShape = { ...held, middle: [.12, .2, .12], ring: [.18, .28, .15], little: [.3, .4, .2] }
  const rest = is(POSES.rest), long = is(POSES.long), loose = is(POSES.loose), cup = is(POSES.cup), pinch = is(held), push = is(pushing)
  const flat = is(POSES.clap), hooked = is(POSES.hooked), chin = is(POSES.chin), open = is(OPEN)
  const onStay = on('pedalL', 5, pedal('L')), pedalR = on('pedalR', 37.9, pedal('R'))
  // The swipe that spins the wheel, and the flat hand that stops it.
  const onTop = on('swipe', 1.42, tyre('R')), drag = on('drag', 7.3, tyre('R')), rim = on('rim', 9, pinchRim)
  const holdR = on('spannerR', 23, spanner('R'))
  // Sample the loaded wrist and the faster return separately. Reuse the fits on all five strokes.
  const ready = on('ready', 27, spanner('R')), pull = on('pull', 27.4, spanner('R'))
  const bite = on('bite', 27.744, spanner('R')), reset = on('reset', 28.02, spanner('R'))
  const stroke = (t: number): Track => [
    [t + .4, pull], [t + .744, bite], [t + .84, bite], [t + 1.02, reset], [t + 1.2, ready],
  ]
  const caughtL = on('caught', 23.75, spanner('L')), holdL = on('spannerL', 37.9, spanner('L'))
  const thighL = on('thighL', 28, onLeg('L')), thighR = on('thighR', 2.7, onLeg('R'))
  const ragL = on('ragL', 43, rag('L')), ragR = on('ragR', 43, rag('R'))

  const R: Track = [
    [0, drag], [.3, drag], [.85, long], [1.05, long], [1.3, onTop], [1.55, onTop], [1.9, loose], [2.35, thighR], [2.85, thighR],
    [3.6, cup], [6.4, cup], [7.1, drag], [7.5, drag],
    // Down to the pocket with the fingers open, and the key is between them by the time it comes out.
    [7.85, is(mixShapes(POSES.loose, held, .2))], [8.15, pinch], [9.6, pinch], [9.98, push], [10.55, push], [10.9, pinch],
    [11.9, pinch], [12.3, push], [13.6, push], [13.9, pinch], [14.0, pinch], [14.3, loose],
    [14.55, thighR], [15.2, thighR], [15.85, loose], [16.45, loose], [17.25, long], [18.1, long], [18.65, loose], [19.4, rest],
    // The spanner: open over it, closed on it as it leaves the counter.
    [20.9, rest], [21.55, open], [21.78, open], [22.12, holdR], [26.2, holdR], [26.6, ready],
    [27, ready], ...stroke(27), ...stroke(28.2), ...stroke(29.4),
    [32.9, ready], ...stroke(32.9), ...stroke(34.1), [35.75, holdR],
    [35.9, holdR], [36.15, open],
    [36.45, pedalR], [39.35, pedalR], [39.65, open], [39.78, open], [40.05, holdR], [41.2, holdR], [41.5, open],
    [41.75, open], [42.0, open], [42.45, ragR], [44.4, ragR], [44.8, loose], [45.2, loose], [45.45, flat],
    [46.7, flat], [47.05, chin], [47.45, chin], [47.75, loose], [48, drag],
  ]
  const L: Track = [
    [0, onStay], [7.5, onStay], [8.05, loose], [8.6, rim], [9.6, rim], [10.05, onStay], [10.55, onStay], [10.9, rim],
    [11.9, rim], [12.35, onStay], [14.0, onStay], [14.55, loose], [15.5, loose], [16.45, loose], [17.25, long], [18.1, long],
    [18.65, loose], [19.4, rest], [22.0, rest], [22.45, is(mixShapes(POSES.rest, OPEN, .5))], [23.3, open], [23.5, open],
    [23.68, caughtL], [23.8, caughtL], [23.98, open], [24.12, open], [24.3, caughtL], [24.45, caughtL], [24.7, loose], [24.95, hooked],
    [25.7, hooked], [26.6, thighL], [30.55, thighL], [30.95, long], [31.1, loose], [31.25, long], [31.4, loose],
    [31.55, long], [31.75, loose], [32.15, loose], [32.5, loose], [32.95, thighL], [35.35, thighL],
    // He takes the spanner from the other hand, stoops with it, and gives it back.
    [35.65, open], [36.0, holdL], [39.8, holdL], [40.12, open], [40.6, rest], [41.3, rest], [41.75, open], [42.0, open],
    [42.45, ragL], [44.65, ragL], [44.95, open], [45.2, loose], [45.45, flat], [46.7, flat], [47.2, rest],
    [47.6, loose], [48, onStay],
  ]

  // An idle hand is never quite still: each finger stirs on its own, and gives a little against the wrist.
  const idle = new Set<Fit>([rest, loose, long, cup, hooked, chin])
  function stirred(side: Side, pose: HandShape, clock: number, weight: number): HandShape {
    if (weight <= 0) return pose
    const q = self.bones[`hand${side}`].quaternion, axis = self.curl[side]
    const flexed = 2 * Math.atan2(q.x * axis.x + q.y * axis.y + q.z * axis.z, q.w)
    const give = -.18 * T.MathUtils.clamp(Math.atan2(Math.sin(flexed), Math.cos(flexed)), -1, 1)
    const out = mixShapes(pose, pose, 0)
    FINGERS.forEach((f, i) => {
      const stir = (give + .07 * Math.sin(clock * (1.1 + .23 * i) + 1.9 * i + (side === 'L' ? 2.4 : 0))) * weight
      out[f] = [out[f][0] + stir, out[f][1] + stir * .8, out[f][2] + stir * .4]
    })
    return out
  }

  function pose(side: Side, track: Track, t: number, clock: number) {
    let i = 0
    while (i < track.length - 2 && t >= track[i + 1][0]) i++
    const [t0, a] = track[i], [t1, b] = track[i + 1]
    const s = ease((t - t0) / Math.max(1e-3, t1 - t0))
    const made = a === b || s <= 0 ? a() : s >= 1 ? b() : mixShapes(a(), b(), s)
    return stirred(side, made, clock, (idle.has(a) ? 1 - s : 0) + (idle.has(b) ? s : 0))
  }

  return {
    // wave: how far his left hand is taken over by a wave to someone passing.
    pose(t: number, clock: number, wave = 0) {
      self.shape('R', pose('R', R, t, clock))
      const left = pose('L', L, t, clock)
      self.shape('L', wave > 0 ? mixShapes(left, POSES.wave, wave) : left)
    },
    // Puts the loop at each shape's moment (seek) and searches it there. Call once, before the loop is shown.
    fit(seek: (t: number) => void) {
      for (const { name, at, search } of searches) {
        seek(at)
        crew.updateMatrixWorld(true)
        fitted.set(name, search())
      }
    },
  }
}

/** Where the pads of a shape meet, or a finger's tip is, in the hand joint's own space. */
export const pinchOf = (self: Person, side: Side, pose: HandShape) =>
  self.jointsIn(side, 'thumb', pose)[3].clone().add(self.jointsIn(side, 'index', pose)[3]).multiplyScalar(.5)

/** A hand turned so that, in this shape, thumb to first finger runs along `across` with the fingers towards `ahead`,
 *  and the grip point that brings the meeting of the two onto `target`. yaw is how the person stands. */
export function pinchAt(self: Person, side: Side, pose: HandShape, across: T.Vector3, ahead: T.Vector3, yaw: () => number) {
  const own = self.jointsIn(side, 'index', pose)[3].clone().sub(self.jointsIn(side, 'thumb', pose)[3]).normalize()
  const basis = (x: T.Vector3, y: T.Vector3) => {
    const a = x.clone().normalize(), b = y.clone().projectOnPlane(a).normalize()
    return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a, b, a.clone().cross(b)))
  }
  const turn = basis(across, ahead).multiply(basis(own, v(0, -1, 0)).invert())
  const offset = pinchOf(self, side, pose).sub(holdOf(side)).applyQuaternion(turn)
  const unyaw = () => new T.Quaternion().setFromAxisAngle(v(0, 1, 0), -yaw())
  return {
    turn,
    at: (target: T.Vector3) => target.clone().sub(offset),
    // The way the fingers and palm face, as the person sees them.
    get f() { return v(0, -1, 0).applyQuaternion(turn).applyQuaternion(unyaw()) },
    get p() { return palmOf(side).applyQuaternion(turn).applyQuaternion(unyaw()) },
    // The same turn made the way the actor makes it, to check against.
    made: () => handTurn(side, v(0, -1, 0).applyQuaternion(turn), palmOf(side).applyQuaternion(turn)),
  }
}
