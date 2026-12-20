import * as T from 'three'

// The space already taken by pipes, cables and hoses. A new run is asked for here first, and is refused if any part of it
// would pass through one that is already up. Runs may meet at their ends, as at an elbow or a tee.
export type Stretch = [T.Vector3, T.Vector3, number]
const cell = .5
let grid = new Map<string, Stretch[]>()

const keys = ([a, b, radius]: Stretch) => {
  const out: string[] = []
  const lo = [0, 1, 2].map(i => Math.floor((Math.min(a.getComponent(i), b.getComponent(i)) - radius) / cell))
  const hi = [0, 1, 2].map(i => Math.floor((Math.max(a.getComponent(i), b.getComponent(i)) + radius) / cell))
  for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) out.push(x + ',' + y + ',' + z)
  return out
}

// Shortest distance between two segments.
const d1 = new T.Vector3(), d2 = new T.Vector3(), w = new T.Vector3(), p = new T.Vector3(), q = new T.Vector3()
function apart(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
  d1.subVectors(b, a); d2.subVectors(d, c); w.subVectors(a, c)
  const A = d1.lengthSq(), E = d2.lengthSq(), F = d2.dot(w), C = d1.dot(w), B = d1.dot(d2), clamp = (v: number) => Math.max(0, Math.min(1, v))
  let s = A > 1e-9 && A * E - B * B > 1e-12 ? clamp((B * F - C * E) / (A * E - B * B)) : 0
  let t = E > 1e-9 ? (B * s + F) / E : 0
  if (t < 0) { t = 0; s = A > 1e-9 ? clamp(-C / A) : 0 } else if (t > 1) { t = 1; s = A > 1e-9 ? clamp((B - C) / A) : 0 }
  return p.copy(a).addScaledVector(d1, s).distanceTo(q.copy(c).addScaledVector(d2, t))
}

const meet = (s: Stretch, o: Stretch) => [s[0], s[1]].some(a => apart(a, a, o[0], o[1]) < .04) || [o[0], o[1]].some(a => apart(a, a, s[0], s[1]) < .04)

export function takeSpace(run: Stretch[]) {
  for (const s of run) for (const key of keys(s)) for (const o of grid.get(key) ?? []) {
    if (!meet(s, o) && apart(s[0], s[1], o[0], o[1]) < s[2] + o[2]) return false
  }
  for (const s of run) for (const key of keys(s)) { const list = grid.get(key); if (list) list.push(s); else grid.set(key, [s]) }
  return true
}

// Room taken without asking, round a knot that already hangs among other runs.
export function holdSpace(run: Stretch[]) {
  for (const s of run) for (const key of keys(s)) { const list = grid.get(key); if (list) list.push(s); else grid.set(key, [s]) }
}

// A curve as short stretches, for hoses and cables.
export const curveStretches = (curve: T.Curve<T.Vector3>, radius: number, parts = 8): Stretch[] => {
  const points = curve.getPoints(parts)
  return points.slice(1).map((b, i) => [points[i], b, radius])
}

export const clearSpace = () => { grid = new Map() }
