import type { Ground, Spot } from '../auto-walk'

// Every place that can be walked to from the places where a visit can start, by the game's own rules of where she may
// stand (engine/auto-walk.ts). A new building is found through its door, so nothing has to be listed.
// 'around' are two more places near it, as a post can hide from one spot what is seen beside it.
export type Stand = Spot & { around: Spot[] }
const step = .4
export function reachable(starts: Spot[], ground: Ground, apart = 1.6): Stand[] {
  // After the first step she stands on a grid, so that no two places beside each other round to the same name.
  const grid = (value: number) => Math.round(value / step)
  const name = (s: Spot) => grid(s.x) + ',' + grid(s.z) + ',' + Math.round(s.y / .6)
  const been = new Set<string>(), waiting: Spot[] = []
  const go = (s: Spot) => { const key = name(s); if (!been.has(key)) { been.add(key); waiting.push(s) } }
  starts.forEach(go)
  const kept: Stand[] = [], near = new Map<string, Spot[]>()
  const cell = (s: Spot, dx = 0, dz = 0) => Math.floor(s.x / apart) + dx + ',' + (Math.floor(s.z / apart) + dz)
  for (let i = 0; i < waiting.length; i++) {
    const at = waiting[i]
    // Spots stand a little apart from each other, but the first one in a place is always kept.
    let alone = true
    for (let dx = -1; dx <= 1 && alone; dx++) for (let dz = -1; dz <= 1 && alone; dz++)
      alone = !near.get(cell(at, dx, dz))?.some(one => Math.hypot(one.x - at.x, one.z - at.z) + 2 * Math.abs(one.y - at.y) < apart)
    if (alone) {
      kept.push({ ...at, around: [] })
      const key = cell(at)
      near.set(key, [...near.get(key) ?? [], at])
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = (grid(at.x) + dx) * step, z = (grid(at.z) + dz) * step
      // She passes a doorway between two steps, so look half way too.
      if (!ground.open(x, z, .17, at.y) || !ground.open((at.x + x) / 2, (at.z + z) / 2, .17, at.y)) continue
      const y = ground.height(x, z, at.y)
      if (Math.abs(y - at.y) <= .6) go({ x, y, z })
    }
  }
  const from = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z) + 2 * Math.abs(a.y - b.y)
  const mine = new Map(kept.map(spot => [spot, [] as Spot[]])), close = new Map<string, Stand[]>()
  for (const spot of kept) close.set(cell(spot), [...close.get(cell(spot)) ?? [], spot])
  for (const at of waiting) {
    let best: Stand | undefined
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const spot of close.get(cell(at, dx, dz)) ?? [])
      if (!best || from(at, spot) < from(at, best)) best = spot
    if (best) mine.get(best)!.push(at)
  }
  for (const [spot, places] of mine) {
    const farthest = (score: (at: Spot) => number) => places.reduce((a, b) => score(b) > score(a) ? b : a, places[0])
    if (!places.length) continue
    const one = farthest(at => from(at, spot)), two = farthest(at => Math.min(from(at, spot), from(at, one)))
    spot.around = [one, two].filter(at => from(at, spot) > .3)
  }
  return kept
}
