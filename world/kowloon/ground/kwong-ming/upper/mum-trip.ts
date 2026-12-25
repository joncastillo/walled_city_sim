// Now and then Mei's mother shuts her book, gets up, lays it on the chair, walks to the fridge, looks inside and
// comes back. Places are metres from her chair in her room: x to the east, z to the south. The fridge door swings on
// its north side, a little in front of where she stops. Every footfall is planned here, so a planted foot stays put.
import * as T from 'three'
import { rise } from './mum-idle'

export const reading = 25
export const hinge = { x: 1.73, z: -1.96 }
// Where her feet rest while she sits, and where she stands once up.
export const seatedFeet = { L: { x: -.11, z: -.355, yaw: .08 }, R: { x: .092, z: -.33, yaw: -.1 } }
const front: [number, number] = [0, -.35]
// Far enough from the chair to stoop to its seat without her knees meeting it.
const back: [number, number] = [0, -.48]
const path: [number, number][] = [front, [.62, -.42], [1.15, -.66], [1.31, -1.33]]

export type Foot = { x: number, z: number, yaw: number, lift: number }
export type Held = 'read' | 'carry' | 'seat'
export type HandAt = 'book' | 'hang' | 'thigh' | 'handle' | 'shelf'
export type Blend<N> = { from: N, to: N, mix: number }
type Keys<N> = [number, N][]
type Step = { t0: number, t1: number, from: Foot, to: Foot }

const ease = (t: number) => T.MathUtils.smootherstep(t, 0, 1)
// Heading is the turn about the upright axis that faces a body along (x, z); zero faces north.
const facing = (x: number, z: number) => Math.atan2(-x, -z)
const near = (angle: number, to: number) => to + Math.atan2(Math.sin(angle - to), Math.cos(angle - to))

const steps: Record<'L' | 'R', Step[]> = { L: [], R: [] }
const where = { L: { ...seatedFeet.L, lift: 0 }, R: { ...seatedFeet.R, lift: 0 } }
const headings: Keys<number> = [], crouch: Keys<number> = [], lean: Keys<number> = [], nod: Keys<number> = [], look: Keys<number> = []
const shut: Keys<number> = [], door: Keys<number> = [], sit: Keys<number> = []
const book: Keys<Held> = [], left: Keys<HandAt> = [], right: Keys<HandAt> = [], gripL: Keys<number> = [], gripR: Keys<number> = []
let clock = 0, heading = 0

function footfall(side: 'L' | 'R', t0: number, t1: number, x: number, z: number, yaw: number) {
  const from = { ...where[side] }, to = { x, z, yaw: near(yaw, from.yaw), lift: 0 }
  steps[side].push({ t0, t1, from, to })
  where[side] = to
}
// Feet side by side at a spot, facing a heading.
const stance = (side: 'L' | 'R', at: [number, number], h: number): [number, number, number] => {
  const s = side === 'L' ? -.092 : .092
  return [at[0] + Math.cos(h) * s, at[1] - Math.sin(h) * s, h]
}
const key = <N>(list: Keys<N>, t: number, value: N) => list.push([t, value])
// Turn on the spot in small steps, the eyes and head going first.
function turnTo(at: [number, number], to: number, seconds: number) {
  const goal = near(to, heading), delta = goal - heading, count = Math.max(2, Math.ceil(Math.abs(delta) / 1.05) + 1)
  const first = delta > 0 ? 'L' : 'R', each = seconds / count
  key(look, clock, 0)
  key(look, clock + Math.min(.4, seconds * .3), T.MathUtils.clamp(delta * .4, -.7, .7))
  key(look, clock + seconds, 0)
  key(headings, clock + each * .3, heading)
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? (first === 'L' ? 'R' : 'L') : first
    const h = heading + delta * Math.min(1, (i + 1) / (count - 1))
    footfall(side, clock + i * each, clock + (i + .85) * each, ...stance(side, at, h))
  }
  key(headings, clock + seconds, goal)
  heading = goal
  clock += seconds
}
// Walk a path, alternate feet, and bring them together at the end.
function walk(points: [number, number][]) {
  const parts = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]))
  const total = parts.reduce((a, b) => a + b, 0)
  const at = (gone: number) => {
    let i = 0
    while (i < parts.length - 1 && gone > parts[i]) gone -= parts[i++]
    const [a, b] = [points[i], points[i + 1]], t = Math.min(1, gone / parts[i])
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as [number, number]
  }
  const way = (gone: number) => {
    const a = at(Math.max(0, gone - .2)), b = at(Math.min(total, gone + .2))
    return facing(b[0] - a[0], b[1] - a[1])
  }
  const count = Math.ceil(total / .31), first: 'L' | 'R' = near(way(.2), heading) > heading ? 'L' : 'R', each = .56
  let time = clock, gone = 0
  for (let i = 0; i <= count; i++) {
    const side = i % 2 ? (first === 'L' ? 'R' : 'L') : first
    // The first step is short and slow to start, the last closes the feet.
    const next = Math.min(total, total * (i + .6) / count), long = i === 0 || i === count ? each * 1.15 : each
    heading = near(way(next), heading)
    footfall(side, time, time + long * .86, ...stance(side, at(next), heading))
    key(headings, time + long * .5, near(way((gone + next) / 2), heading))
    gone = next
    time += long
  }
  clock = time
}
const hold = <N>(list: Keys<N>, seconds: number, value: N) => { key(list, clock, list.length ? list[list.length - 1][1] : value); key(list, clock + seconds, value) }

// Start: seated, the book open in both hands.
for (const [list, value] of [[crouch, 0], [lean, -.12], [nod, -.51], [shut, 0], [door, 0], [sit, 0], [gripL, 0], [gripR, 0]] as const) key(list, 0, value)
key(book, 0, 'read'); key(left, 0, 'book'); key(right, 0, 'book'); key(headings, 0, 0); key(look, 0, 0)
// A glance up, then the book is shut: the right hand takes its half over and stays on top to carry it.
hold(nod, .5, -.3)
clock = .5
hold(shut, 1.1, 1)
clock += 1.2
// Up out of the chair with the book clasped between her hands, drawn in before her.
const upAt = clock
hold(book, 1, 'carry')
key(sit, clock, 0)
clock += 2.2
key(sit, clock, 1)
hold(nod, .3, -.2)
// Round to face the chair, stoop, lay the book on the seat and straighten.
footfall('L', clock, clock + .4, ...stance('L', back, 0))
footfall('R', clock + .35, clock + .75, ...stance('R', back, 0))
clock += .75
turnTo(back, Math.PI, 1.9)
for (const [list, value] of [[crouch, 0], [lean, -.04], [nod, -.2]] as const) key(list, clock, value)
for (const [list, value] of [[crouch, .23], [lean, -1.05], [nod, -.3]] as const) key(list, clock + 1, value)
hold(book, 0, 'carry'); key(book, clock + 1.05, 'seat')
// The hand underneath slips out just before the book meets the seat.
hold(left, 0, 'book'); key(left, clock + .55, 'book'); key(left, clock + 1.35, 'thigh'); key(left, clock + 1.7, 'thigh'); key(left, clock + 2.3, 'hang')
hold(right, 0, 'book'); key(right, clock + 1.25, 'book'); key(right, clock + 1.75, 'hang')
for (const [list, value] of [[crouch, .23], [lean, -1.05], [nod, -.3]] as const) key(list, clock + 1.3, value)
clock += 1.3
for (const [list, value] of [[crouch, 0], [lean, -.04], [nod, -.12]] as const) key(list, clock + 1, value)
clock += 1
turnTo(back, facing(path[1][0] - back[0], path[1][1] - back[1]), 1.3)
walk([back, ...path.slice(1)])
const fridge = -Math.PI / 2
turnTo(path[path.length - 1], fridge, .9)
// The left hand takes the handle and draws the door open, as far as she can follow it.
hold(left, 0, 'hang'); key(left, clock + .7, 'handle'); key(left, clock + 1.9, 'handle'); key(left, clock + 2.45, 'hang')
hold(gripL, 0, 0); key(gripL, clock + .66, 0); key(gripL, clock + 1.0, .8); key(gripL, clock + 1.9, .8); key(gripL, clock + 2.35, 0)
hold(door, 0, 0); key(door, clock + .85, 0); key(door, clock + 1.85, 1)
// She stoops to the handle: standing straight, her arm would not reach the bar.
for (const [list, now, value] of [[lean, -.04, -.32], [crouch, 0, .13]] as const) { key(list, clock, now); key(list, clock + .7, value); key(list, clock + 1.8, value) }
hold(nod, 0, -.12); key(nod, clock + .6, -.45); key(nod, clock + 1.3, -.25)
clock += 1.8
// She bends to see in, her fingers on the edge of the upper shelf.
hold(lean, .8, -.5); hold(crouch, .8, .18); hold(nod, .8, -.16)
hold(right, 0, 'hang'); key(right, clock + 1.2, 'shelf'); key(right, clock + 2.3, 'shelf'); key(right, clock + 3.1, 'hang')
key(look, clock + .5, 0); key(look, clock + 1.2, .14); key(look, clock + 2.1, -.2); key(look, clock + 2.9, 0)
hold(gripR, 0, 0); key(gripR, clock + 1.5, .3); key(gripR, clock + 2.2, .3); key(gripR, clock + 2.8, 0)
clock += 2.8
hold(lean, .9, -.08); hold(crouch, .9, 0)
clock += .7
// She takes the handle again and pushes the door to.
hold(left, 0, 'hang'); key(left, clock + .6, 'handle'); key(left, clock + 1.65, 'handle'); key(left, clock + 2.2, 'hang')
hold(gripL, 0, 0); key(gripL, clock + .56, 0); key(gripL, clock + .9, .8); key(gripL, clock + 1.6, .8); key(gripL, clock + 2.05, 0)
hold(door, 0, 1); key(door, clock + .65, 1); key(door, clock + 1.6, 0)
for (const [list, now, value] of [[lean, -.08, -.48], [crouch, 0, .2]] as const) { key(list, clock, now); key(list, clock + .6, value); key(list, clock + 1.65, value); key(list, clock + 2.2, now) }
hold(nod, .6, -.3)
clock += 2.2
turnTo(path[path.length - 1], facing(path[2][0] - path[3][0], path[2][1] - path[3][1]), 1.1)
hold(nod, .5, -.2)
walk([back, ...path.slice(1)].reverse())
turnTo(back, Math.PI, 1.3)
// Stoop for the book and take it up.
for (const [list, value] of [[crouch, 0], [lean, -.04], [nod, -.2]] as const) key(list, clock, value)
for (const [list, value] of [[crouch, .23], [lean, -1.05], [nod, -.3]] as const) { key(list, clock + 1, value); key(list, clock + 1.35, value) }
hold(right, 0, 'hang'); key(right, clock + 1, 'book')
hold(left, 0, 'hang'); key(left, clock + 1.2, 'hang'); key(left, clock + 1.9, 'book')
key(book, clock + 1.1, 'seat'); key(book, clock + 2.2, 'carry')
clock += 1.35
for (const [list, value] of [[crouch, 0], [lean, -.04], [nod, -.15]] as const) key(list, clock + 1, value)
clock += 1
turnTo(back, 0, 1.9)
footfall('L', clock, clock + .4, ...stance('L', front, 0))
footfall('R', clock + .35, clock + .75, ...stance('R', front, 0))
clock += .75
// Her feet go back to where they rest, then she lets herself down.
footfall('L', clock, clock + .4, seatedFeet.L.x, seatedFeet.L.z, seatedFeet.L.yaw)
footfall('R', clock + .4, clock + .8, seatedFeet.R.x, seatedFeet.R.z, seatedFeet.R.yaw)
clock += .85
const downAt = clock
key(sit, clock, 1)
clock += 2.3
key(sit, clock, 0)
key(book, downAt + 1.3, 'carry'); key(book, clock + .4, 'read')
hold(lean, 0, -.04); key(lean, clock, -.12)
// Settled, she opens it at her place.
clock += .5
hold(shut, 1.2, 0)
hold(nod, 1, -.51)
clock += 1.4
export const trip = clock

function blend<N>(keys: Keys<N>, t: number): Blend<N> {
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++
  const [t0, from] = keys[i], [t1, to] = keys[Math.min(i + 1, keys.length - 1)]
  return { from, to, mix: t1 > t0 ? ease((t - t0) / (t1 - t0)) : 1 }
}
const value = (keys: Keys<number>, t: number) => { const b = blend(keys, t); return b.from + (b.to - b.from) * b.mix }
// Straight through the keys without stopping at each, for turning as she walks.
function flow(keys: Keys<number>, t: number) {
  let sum = 0
  for (let k = -2; k <= 2; k++) {
    const at = t + k * .11
    let i = 0
    while (i < keys.length - 2 && at >= keys[i + 1][0]) i++
    const [t0, a] = keys[i], [t1, b] = keys[i + 1]
    sum += a + (b - a) * T.MathUtils.clamp((at - t0) / (t1 - t0 || 1), 0, 1)
  }
  return sum / 5
}

export function footAt(side: 'L' | 'R', t: number): Foot {
  const list = steps[side]
  let step: Step | undefined
  for (const next of list) { if (next.t0 > t) break; step = next }
  if (!step) return { ...seatedFeet[side], lift: 0 }
  const u = T.MathUtils.clamp((t - step.t0) / (step.t1 - step.t0), 0, 1), s = ease(u), { from, to } = step
  const far = Math.min(1, Math.hypot(to.x - from.x, to.z - from.z) / .2 + Math.abs(to.yaw - from.yaw))
  return { x: from.x + (to.x - from.x) * s, z: from.z + (to.z - from.z) * s, yaw: from.yaw + (to.yaw - from.yaw) * s, lift: Math.sin(Math.PI * u) * .045 * far }
}
// How far she is from the chair to standing, by the take's own timing: up, forward and the bend that goes with it.
function rising(amount: number) {
  const x = T.MathUtils.clamp(amount, 0, 1) * (rise.length - 1), i = Math.min(rise.length - 2, Math.floor(x))
  return rise[i].map((v, c) => v + (rise[i + 1][c] - v) * (x - i))
}

export type Trip = ReturnType<typeof at>
function at(t: number) {
  const feet = { L: footAt('L', t), R: footAt('R', t) }
  // Her weight stays between her feet, leaning a little over the one she stands on.
  let x = 0, z = 0
  for (let k = -3; k <= 3; k++) {
    const l = footAt('L', t + k * .09), r = footAt('R', t + k * .09)
    x += (l.x + r.x) / 14
    z += (l.z + r.z) / 14
  }
  const sitting = blend(sit, t)
  const amount = sitting.from + (sitting.to - sitting.from) * T.MathUtils.clamp(timeIn(sit, t), 0, 1)
  const [height, forward, bend] = rising(amount)
  // The bend of getting up, which comes to nothing both seated and standing.
  const tip = bend - rise[rise.length - 1][2] * amount
  return {
    feet, x, z, up: height, forward,
    heading: flow(headings, t), crouch: value(crouch, t), lean: value(lean, t) - Math.max(0, tip), nod: value(nod, t),
    look: value(look, t), shut: value(shut, t), door: value(door, t),
    book: blend(book, t), left: blend(left, t), right: blend(right, t), gripL: value(gripL, t), gripR: value(gripR, t),
  }
}
// How far through its stretch a track is, without easing.
function timeIn(keys: Keys<number>, t: number) {
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++
  const [t0] = keys[i], [t1] = keys[i + 1]
  return t1 > t0 ? (t - t0) / (t1 - t0) : 1
}
export const mumTrip = (t: number) => t < 0 || t >= trip ? null : at(t)
