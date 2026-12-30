// Mum's fingers. The arm is placed first (mum.ts); these close each hand round what it then holds, open it before
// it takes a thing, and keep an idle hand slightly curled and never quite still.
import * as T from 'three'
import { FINGERS } from '../../../../../components/characters/people/hand'
import { HAND_SHAPES, mixShapes, rod, type HandShape, type Person, type Solid } from '../../../../../components/characters/people'
import type { Side } from '../../../../../components/characters/people/skeleton'
import type { Book } from './mum-book'
import type { Blend, HandAt } from './mum-trip'

type Bend = [number, number, number]
const shape = (index: Bend, middle: Bend, ring: Bend, little: Bend, thumb: HandShape['thumb'], spread = 0): HandShape =>
  ({ index, middle, ring, little, thumb, spread })
// A hand with nothing in it, and one opened ready to take something.
const IDLE = HAND_SHAPES.rest
const OPEN = shape([.1, .16, .1], [.14, .2, .12], [.2, .24, .14], [.24, .28, .16], [.25, .35, .05, .1], .08)
// Thumb and first finger apart over the corner of a leaf, then closed on it. The others stay above the page.
const READY = shape([.35, .35, .2], [.2, .3, .2], [.28, .38, .22], [.34, .42, .24], [.45, .35, .05, .1])
const LEAF = shape([.7, .65, .35], [.3, .42, .25], [.38, .5, .28], [.44, .52, .3], [.9, .1, .2, .3])
// The finger pads on the side of her neck, and a strand of hair carried between thumb and first finger.
const KNEAD = shape([.3, .42, .25], [.34, .46, .28], [.4, .52, .3], [.55, .6, .32], [.2, .3, .1, .15], .04)
const STRAND = shape([.35, .55, .35], [.45, .6, .35], [.85, .95, .55], [1.0, 1.05, .55], [.85, .1, .2, .35])
// The pads of the first two fingers on the edge of a fridge shelf.
const NUDGE = shape([.15, .25, .15], [.2, .3, .18], [.55, .65, .35], [.7, .75, .4], [.35, .35, .1, .15], .03)
const MOST = shape([1.1, 1.3, .8], [1.15, 1.35, .8], [1.2, 1.35, .8], [1.25, 1.35, .8], [1, 0, .4, .5])
// The book's halves as mum-book.ts builds them: cover and pages together.
const HALF = new T.Vector3(.071, .0107, .0996)

const smooth = (a: number, b: number, t: number) => T.MathUtils.smootherstep(t, a, b)

export function mumHands(mum: Person, book: Book) {
  const { bones } = mum
  const reading: Partial<Record<Side, HandShape>> = {}, shut: Partial<Record<Side, HandShape>> = {}
  const thigh: Partial<Record<Side, HandShape>> = {}
  const tucks: Partial<Record<Side, HandShape[]>> = {}
  let handle: HandShape | undefined, shelf: HandShape | undefined
  const shown: Partial<Record<Side, HandShape>> = {}
  let now = 0, step = 0

  // From the world into a hand joint's own space, and back.
  function into(side: Side, at: T.Vector3) {
    return bones[`hand${side}`].worldToLocal(at)
  }
  // One or both halves of the book as a hand meets them.
  function bookSolid(side: Side, which: Side[]): Solid {
    const hand = bones[`hand${side}`]
    hand.updateWorldMatrix(true, false)
    const parts = which.map(s => {
      const half = book.halves[s]
      half.updateWorldMatrix(true, false)
      const back = half.matrixWorld.clone().invert().multiply(hand.matrixWorld)
      return { back, x: (s === 'L' ? -1 : 1) * HALF.x }
    })
    const q = new T.Vector3()
    return p => Math.min(...parts.map(({ back, x }) => {
      q.copy(p).applyMatrix4(back)
      const dx = Math.abs(q.x - x) - HALF.x, dy = Math.abs(q.y - .0033) - HALF.y, dz = Math.abs(q.z) - HALF.z
      return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0)
    }))
  }
  // A point of one half of the book, in a hand's own space.
  function onHalf(side: Side, x: number, y: number, z: number) {
    const half = book.halves[side]
    half.updateWorldMatrix(true, false)
    return into(side, half.localToWorld(new T.Vector3((side === 'L' ? -1 : 1) * x, y, z)))
  }

  // A thumb to a point, going round the thing and not through it: the nearest of several starts, each refined.
  // Given where it was a moment ago it only looks near there, so it cannot leap to another way of reaching.
  const LIMITS = [[-1.6, 1.6], [-1, 1.2], [-.6, 1.4], [-.6, 1.4]]
  function thumbRound(side: Side, fit: HandShape, target: T.Vector3, solid: Solid, parts = [2], weight = .3, was?: HandShape['thumb']): HandShape {
    const probe = new T.Vector3()
    const miss = (x: number[]) => {
      const points = mum.jointsIn(side, 'thumb', { ...fit, thumb: x as HandShape['thumb'] })
      let cost = points[3].distanceTo(target)
      if (was) for (let i = 0; i < 4; i++) cost += .004 * Math.abs(x[i] - was[i])
      for (const part of parts) for (const t of [.25, .5, .75, 1])
        cost += weight * Math.max(0, .009 - solid(probe.copy(points[part]).lerp(points[part + 1], t)))
      return cost
    }
    let value: number[] = [...(was ?? fit.thumb)], best = miss(value)
    if (!was) for (const oppose of [-1.4, -1, -.5, 0, .5, 1, 1.4]) for (const out of [-.8, -.4, 0, .4, .8]) for (const bend of [-.3, 0, .4, .8, 1.1]) {
      const tried = [oppose, out, bend, bend], cost = miss(tried)
      if (cost < best) { best = cost; value = tried }
    }
    for (let step = .3; step > .004; step *= .6) for (let pass = 0; pass < 4; pass++) for (let i = 0; i < 4; i++) for (const way of [-1, 1]) {
      const tried = [...value]
      tried[i] = T.MathUtils.clamp(tried[i] + way * step, LIMITS[i][0], LIMITS[i][1])
      const cost = miss(tried)
      if (cost < best - 1e-6) { best = cost; value = tried }
    }
    return { ...fit, thumb: value as HandShape['thumb'] }
  }

  // Under her half of the open book: fingers up against the cover and the thumb down on the page. As the hand
  // slides to the spine (inward) the thumb drops outside the edge and tucks under.
  function onBook(side: Side, inward: number): HandShape {
    const under = reading[side] ??= (() => {
      const solid = bookSolid(side, [side])
      return thumbRound(side, mum.wrap(side, solid, { most: MOST }), onHalf(side, .122, side === 'L' ? .01 : .022, .074), solid, [1, 2], .5)
    })()
    if (inward <= 0) return under
    // The way round, worked out once: off the page, out past the edge, down, then in beneath.
    const round = tucks[side] ??= (() => {
      const solid = bookSolid(side, [side])
      let last = under
      return ([[.158, .026, .07], [.156, -.012, .065], [.09, -.026, .04]] as const).map(([x, y, z]) =>
        last = thumbRound(side, under, onHalf(side, x, y, z), solid, [2], .3, last.thumb))
    })()
    const way = [under, ...round], at = [0, .2, .45, 1]
    let i = 0
    while (i < way.length - 2 && inward > at[i + 1]) i++
    return mixShapes(way[i], way[i + 1], smooth(at[i], at[i + 1], inward))
  }
  // On the shut book: fingers round whichever face they meet, the right hand's thumb down the side. The wrists
  // give a little as she moves with it, so this is fitted as she goes and eased, never snapped.
  function onShut(side: Side): HandShape {
    const solid = bookSolid(side, ['L', 'R'])
    let fit = mum.wrap(side, solid, { most: MOST })
    if (side === 'R') {
      book.group.updateWorldMatrix(true, false)
      fit = thumbRound(side, fit, into(side, book.group.localToWorld(new T.Vector3(-.152, .012, .06))), solid, [2], .3, shut[side]?.thumb)
    }
    const before = shut[side]
    return shut[side] = before ? mixShapes(before, fit, 1 - Math.exp(-step * 10)) : fit
  }
  function held(side: Side): HandShape {
    const under = onBook(side, 0)
    if (!book.closed) { delete shut[side]; return under }
    return mixShapes(under, onShut(side), smooth(.2, .8, book.closed))
  }
  // Fingers laid round her own thigh.
  function onThigh(side: Side, settled: boolean): HandShape {
    if (!settled) return thigh[side] ?? IDLE
    return thigh[side] ??= (() => {
      bones[`hand${side}`].updateWorldMatrix(true, false)
      const hip = bones[`hip${side}`], knee = bones[`knee${side}`]
      hip.updateWorldMatrix(true, true)
      const a = into(side, hip.getWorldPosition(new T.Vector3())), b = into(side, knee.getWorldPosition(new T.Vector3()))
      return mum.wrap(side, rod(a, b, .062), { most: IDLE, free: IDLE })
    })()
  }
  // Round the fridge door's upright bar: door is the live door, and the bar is as meis-things.ts builds it. The
  // hand rolls a little as the door swings, so the fingers are fitted as it goes.
  function onHandle(door: T.Object3D): HandShape {
    bones.handL.updateWorldMatrix(true, false)
    door.updateWorldMatrix(true, false)
    const a = into('L', door.localToWorld(new T.Vector3(.485, .66, .085))), b = into('L', door.localToWorld(new T.Vector3(.485, .9, .085)))
    const bar = rod(a, b, .011)
    const wrapped = mum.wrap('L', bar, { most: MOST })
    // Fit the thumb to the fingers as they curl, including the lag as the door swings.
    const grip = handle ? mixShapes(handle, wrapped, 1 - Math.exp(-step * 14)) : wrapped
    const [knuckle, middle, last, tip] = mum.jointsIn('L', 'index', grip)
    // Match the tapered finger in hand.ts. The thumb rests on the upper side of the
    // middle segment, one thumb pad radius clear of the skin.
    const length = knuckle.distanceTo(middle)
    const base = rod(knuckle, middle, .28 * length)
    const mid = rod(middle, last, .26 * length)
    const end = rod(last, tip, .23 * length)
    const outside: Solid = p => Math.min(bar(p), base(p), mid(p), end(p))
    const up = b.clone().sub(a).projectOnPlane(last.clone().sub(middle)).normalize()
    const target = middle.clone().lerp(last, .5).addScaledVector(up, .26 * length + .009)
    return handle = thumbRound('L', grip, target, outside, [1, 2], 2, handle?.thumb)
  }
  // Two fingertips over the front edge of the fridge's upper wire shelf and the thumb beneath (meis-things.ts).
  function onShelf(inFridge: (x: number, y: number, z: number) => T.Vector3): HandShape {
    bones.handR.updateWorldMatrix(true, false)
    const at = (x: number, y: number, z: number) => into('R', inFridge(x, y, z))
    let out = mum.fingerTo('R', 'index', at(-.035, .874, .17), NUDGE)
    out = mum.fingerTo('R', 'middle', at(-.058, .874, .17), out)
    return shelf = thumbRound('R', out, at(-.03, .853, .178), rod(at(-.11, .865, .175), at(.02, .865, .175), .005), [2], .3, shelf?.thumb)
  }

  // An idle hand stirs: each finger in its own time.
  function alive(from: HandShape, side: Side, amount: number): HandShape {
    const out = mixShapes(from, from, 0)
    if (amount <= 0) return out
    FINGERS.forEach((f, i) => {
      const k = i + (side === 'L' ? 0 : 4)
      const stir = amount * (.055 * Math.sin(now * (.71 + .09 * k) + k * 1.9) + .03 * Math.sin(now * (1.67 - .11 * i) + k))
      out[f] = [out[f][0] + stir, out[f][1] + stir * .8, out[f][2] + stir * .4]
    })
    return out
  }
  // No finger goes anywhere in one frame: each hand follows what is asked of it a moment behind.
  const pose = (side: Side, what: HandShape) => {
    const before = shown[side]
    mum.shape(side, shown[side] = before ? mixShapes(before, what, 1 - Math.exp(-step * 20)) : what)
  }

  // Through an open hand from one hold to another: let go first, and close only on arrival.
  function travel(side: Side, b: Blend<HandAt>, at: (name: HandAt) => HandShape): HandShape {
    const free = alive(IDLE, side, 1)
    if (b.from === b.to) return at(b.to)
    const open = b.from === 'book' || b.from === 'handle' || b.to === 'book' || b.to === 'handle' || b.to === 'shelf' ? OPEN : free
    return b.mix < .5 ? mixShapes(at(b.from), open, smooth(0, b.from === 'book' || b.from === 'handle' ? .3 : .5, b.mix))
      : mixShapes(open, at(b.to), smooth(b.to === 'book' ? .7 : .5, 1, b.mix))
  }

  return {
    begin(time: number, dt: number) { now = time; step = Math.min(dt, .1) },
    /** A slight turn of a free wrist, in the hand's own space. */
    drift(side: Side) {
      const k = side === 'L' ? 0 : 2.3
      return new T.Quaternion().setFromEuler(new T.Euler(.05 * Math.sin(now * .83 + k), .04 * Math.sin(now * .57 + k * 2), .03 * Math.sin(now * 1.21 + k)))
    },
    pose, alive, onBook, held,
    /** Where thumb and first finger meet on a leaf, in the hand joint's own space. */
    pinchPoint(side: Side) {
      return mum.jointsIn(side, 'index', LEAF)[3].clone().lerp(mum.jointsIn(side, 'thumb', LEAF)[3], .5)
    },
    /** The hand that turns the leaf: ready is how far it has left the book, grip how firmly it has the corner,
     *  above and below where the two pads go. */
    leaf(side: Side, resting: HandShape, ready: number, grip: number, above: T.Vector3, below: T.Vector3) {
      let out = mixShapes(resting, READY, ready)
      if (grip > 0) {
        bones[`hand${side}`].updateWorldMatrix(true, false)
        let exact = mum.fingerTo(side, 'index', into(side, above.clone()), LEAF)
        exact = mum.fingerTo(side, 'thumb', into(side, below.clone()), exact)
        out = mixShapes(out, exact, grip)
      }
      pose(side, out)
    },
    /** The free hand at her neck or hair: knead runs -1 to 1 as the fingers work. */
    touch(side: Side, from: HandShape, to: 'neck' | 'hair', weight: number, knead: number, pad: T.Vector3) {
      let goal = to === 'neck' ? KNEAD : STRAND
      if (to === 'neck') {
        // Each of the three long fingers curls until its pad is on the skin, one above another.
        bones[`hand${side}`].updateWorldMatrix(true, false)
        const up = new T.Vector3(0, 1, 0).transformDirection(bones.head.matrixWorld)
        for (const [f, rise] of [['index', .016], ['middle', 0], ['ring', -.016]] as const)
          goal = mum.fingerTo(side, f, into(side, pad.clone().addScaledVector(up, rise)), goal)
        goal = mixShapes(goal, goal, 0)
        FINGERS.forEach((f, i) => { const bend = .2 * knead * Math.cos(i * .7); goal[f] = [goal[f][0] + bend, goal[f][1] + bend, goal[f][2] + bend * .5] })
      }
      pose(side, weight < .5 ? mixShapes(from, OPEN, smooth(0, .5, weight)) : mixShapes(OPEN, goal, smooth(.5, 1, weight)))
    },
    /** Away from the chair. */
    trip(side: Side, b: Blend<HandAt>, grip: number, door: T.Object3D | undefined, inFridge: (x: number, y: number, z: number) => T.Vector3) {
      const settled = b.from === b.to || b.mix >= .999
      const at = (name: HandAt): HandShape => {
        if (name === 'book') return held(side)
        if (name === 'thigh') return onThigh(side, settled && b.to === 'thigh')
        if (name === 'shelf') return door?.parent ? mixShapes(OPEN, onShelf(inFridge), smooth(0, .3, grip)) : OPEN
        if (name === 'handle') {
          if (!door || grip <= 0) { handle = undefined; return OPEN }
          return mixShapes(OPEN, onHandle(door), smooth(0, .8, grip))
        }
        return alive(IDLE, side, 1)
      }
      pose(side, travel(side, b, at))
    },
  }
}
