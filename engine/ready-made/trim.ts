import * as T from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import type { Sight } from './sight'
import type { Stand } from './spots'
import { taken, type Part } from './parts'

// Leaves out detail that is too fine to see from the nearest place where she can stand. A phone draws every triangle of
// what is near her, also the ones smaller than a point of its screen. Nothing has to be listed or measured by hand: a new
// object is trimmed when the street is made for phones.
// '?make&trim=off' keeps every triangle, to compare.
export type Trimmed = { shape: T.BufferGeometry, ends: number[] }

// How large a point of the sharpest phone screen looks from one metre away, in metres.
const point = .0007
// Her camera goes this far from the spot she stands on, and is never taken to be nearer than 'least'.
const reach = 1.5, least = 1, eyes = 1.5
// How far shading may turn, and how much a colour may change, over a surface that is made simpler.
const turn = .05, tint = .03
const flags: ('ErrorAbsolute' | 'LockBorder' | 'Prune')[] = ['ErrorAbsolute', 'LockBorder', 'Prune']

// How far each part is from the nearest place that sees it.
export function nearest({ parts, seen }: Sight, spots: Stand[]) {
  const box = new T.Box3(), eye = new T.Vector3(), at = new T.Vector3()
  return parts.map(({ still: { shape }, faces }, i) => {
    const order = shape.index!.array, points = shape.attributes.position
    box.makeEmpty()
    for (const face of faces) for (let k = 0; k < 3; k++) box.expandByPoint(at.fromBufferAttribute(points, order[face * 3 + k]))
    let near = Infinity
    for (const [w, bits] of seen[i].entries()) for (let s = 0; s < 32; s++) if (bits >>> s & 1) {
      const { x, y, z } = spots[w * 32 + s]
      near = Math.min(near, box.distanceToPoint(eye.set(x, y + eyes, z)))
    }
    return near
  })
}

const kept = new URLSearchParams(globalThis.location?.search).get('trim') === 'off'
export async function trimmer(keepAll = kept) {
  await MeshoptSimplifier.ready
  // Leaving out what is smaller than a point ('Prune') still counts as an experiment there.
  MeshoptSimplifier.useExperimentalFeatures = true
  return (part: Part, away: number) => trimmed(part, away, keepAll)
}

// 'ends' says how many triangles each name of the still shape has up to its end.
function trimmed(part: Part, away: number, keepAll: boolean): Trimmed {
  const shape = taken(part), { faces, still: { names } } = part, runs: [from: number, to: number][] = []
  let to = 0
  for (const { end } of names) {
    const from = to
    while (to < faces.length && faces[to] < end) to++
    runs.push([from, to])
  }
  if (keepAll) return { shape, ends: runs.map(([, to]) => to) }
  const error = point * Math.max(least, away - reach), order = shape.index!.array as Uint32Array
  const points = shape.attributes.position.array as Float32Array, count = points.length / 3
  // What else a corner carries, in units in which 'error' is as much as may change.
  const looks = Object.entries(shape.attributes).filter(([name]) => name !== 'position')
  const each = looks.reduce((sum, [, { itemSize }]) => sum + itemSize, 0), all = new Float32Array(count * each), weights: number[] = []
  for (const [name, { array, itemSize }] of looks) {
    const weight = /^uv/.test(name) ? metresPer(points, array, order) : error / (name === 'normal' ? turn : tint)
    for (let k = 0; k < itemSize; k++) {
      for (let i = 0; i < count; i++) all[i * each + weights.length] = array[i * itemSize + k]
      weights.push(weight)
    }
  }
  const left: Uint32Array[] = []
  // Each name by itself, so that a tap still finds what it is. The outer edges stay where they are, as another part goes on
  // from there.
  for (const [from, to] of runs) {
    const own = order.slice(from * 3, to * 3)
    if (own.length < 6) left.push(own)
    else if (!each) left.push(MeshoptSimplifier.simplify(own, points, 3, 0, error, flags)[0])
    else left.push(MeshoptSimplifier.simplifyWithAttributes(own, points, 3, all, each, weights, null, 0, error, flags)[0])
  }
  let sum = 0
  const ends = left.map(list => sum += list.length / 3), index = new Uint32Array(sum * 3)
  // A part that was seen is never left out as a whole.
  if (!sum) return { shape, ends: runs.map(([, to]) => to) }
  left.forEach((list, i) => index.set(list, (ends[i] * 3) - list.length))
  shape.setIndex(new T.BufferAttribute(index, 1))
  // Without the corners that no triangle uses any more.
  const every = Uint32Array.from({ length: sum }, (_, i) => i)
  return { shape: taken({ ...part, still: { ...part.still, shape }, faces: every }), ends }
}

// How many metres of the surface one unit of its picture covers.
function metresPer(points: ArrayLike<number>, places: ArrayLike<number>, order: Uint32Array) {
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  let real = 0, flat = 0, long = 0, wide = 0
  for (let i = 0; i < order.length; i += 3) {
    const [p, q, r] = order.subarray(i, i + 3)
    a.fromArray(points, p * 3)
    real += b.fromArray(points, q * 3).sub(a).cross(c.fromArray(points, r * 3).sub(a)).length()
    flat += Math.abs((places[q * 2] - places[p * 2]) * (places[r * 2 + 1] - places[p * 2 + 1]) -
      (places[r * 2] - places[p * 2]) * (places[q * 2 + 1] - places[p * 2 + 1]))
    long += Math.hypot(points[q * 3] - points[p * 3], points[q * 3 + 1] - points[p * 3 + 1], points[q * 3 + 2] - points[p * 3 + 2])
    wide += Math.hypot(places[q * 2] - places[p * 2], places[q * 2 + 1] - places[p * 2 + 1])
  }
  // A picture that runs one way only, such as a shade from top to bottom, covers no area.
  const each = flat > 1e-12 ? Math.sqrt(real / flat) : long / wide
  return Number.isFinite(each) ? each : 0
}
