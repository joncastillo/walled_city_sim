import type { Ground, Spot } from '../auto-walk'

// Every place that can be walked to from the places where a visit can start, by the game's own rules of where she may
// stand (engine/auto-walk.ts). A new building is found through its door, so nothing has to be listed.
const step = .4
export function reachable(starts: Spot[], ground: Ground, apart = 1.6): Spot[] {
  const name = (s: Spot) => Math.round(s.x / step) + ',' + Math.round(s.z / step) + ',' + Math.round(s.y / .6)
  const been = new Set<string>(), waiting: Spot[] = []
  const go = (s: Spot) => { const key = name(s); if (!been.has(key)) { been.add(key); waiting.push(s) } }
  starts.forEach(go)
  const kept: Spot[] = [], near = new Map<string, Spot[]>()
  const cell = (s: Spot, dx = 0, dz = 0) => Math.floor(s.x / apart) + dx + ',' + (Math.floor(s.z / apart) + dz)
  for (let i = 0; i < waiting.length; i++) {
    const at = waiting[i]
    // Spots stand a little apart from each other, but the first one in a place is always kept.
    let alone = true
    for (let dx = -1; dx <= 1 && alone; dx++) for (let dz = -1; dz <= 1 && alone; dz++)
      alone = !near.get(cell(at, dx, dz))?.some(one => Math.hypot(one.x - at.x, one.z - at.z) + 2 * Math.abs(one.y - at.y) < apart)
    if (alone) {
      kept.push(at)
      const key = cell(at)
      near.set(key, [...near.get(key) ?? [], at])
    }
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const x = at.x + dx, z = at.z + dz
      // She passes a doorway between two steps, so look half way too.
      if (!ground.open(x, z, .17, at.y) || !ground.open(at.x + dx / 2, at.z + dz / 2, .17, at.y)) continue
      const y = ground.height(x, z, at.y)
      if (Math.abs(y - at.y) <= .6) go({ x, y, z })
    }
  }
  return kept
}
