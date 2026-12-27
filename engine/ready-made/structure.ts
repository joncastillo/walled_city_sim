import type { Spot } from '../areas'
import type { Listed } from './index'

// The boxes archive also tells us which real chunks hold the large surfaces around the player.
// Its coordinates are centimetres. Keep an index of the horizontal and vertical slabs without drawing them.
const size = 8, cell = 500, reach = 275
type Surface = { index: number, piece: number, axis: 0 | 1 | 2, area: number }

export function structureIndex(file: ArrayBuffer, pieces: Listed[]) {
  const boxes = new Int16Array(file), grid = new Map<string, Surface[]>()
  const home = (value: number) => Math.floor(value / cell)
  let index = 0
  for (const [piece, { boxes: count = 0 }] of pieces.entries()) {
    const end = index + count * size
    for (; index < end; index += size) {
      const x = boxes[index + 3] - boxes[index], y = boxes[index + 4] - boxes[index + 1], z = boxes[index + 5] - boxes[index + 2]
      let axis: Surface['axis'], area: number
      if (y <= 25 && x >= 20 && z >= 20) { axis = 1; area = x * z }
      else if (x <= 25 && y >= 25 && z >= 35) { axis = 0; area = y * z }
      else if (z <= 25 && y >= 25 && x >= 35) { axis = 2; area = x * y }
      else continue
      const entry = { index, piece, axis, area }
      for (let x = home(boxes[index]); x <= home(boxes[index + 3]); x++) {
        for (let z = home(boxes[index + 2]); z <= home(boxes[index + 5]); z++) {
          const key = x + ',' + z, list = grid.get(key)
          if (list) list.push(entry)
          else grid.set(key, [entry])
        }
      }
    }
  }
  const memo = new WeakMap<Spot, Set<number>>()
  return (at: Spot) => {
    const previous = memo.get(at)
    if (previous) return previous
    const x = at.x * 100, y = (at.y ?? 0) * 100, z = at.z * 100, ceiling = (at.ceiling ?? Infinity) * 100
    const best: { piece: number, weight: number }[] = []
    const keep = (side: number, piece: number, weight: number) => {
      if (!best[side] || weight < best[side].weight) best[side] = { piece, weight }
    }
    for (let col = home(x - reach); col <= home(x + reach); col++) for (let row = home(z - reach); row <= home(z + reach); row++) {
      for (const { index: k, piece, axis, area } of grid.get(col + ',' + row) ?? []) {
        const x0 = boxes[k], y0 = boxes[k + 1], z0 = boxes[k + 2], x1 = boxes[k + 3], y1 = boxes[k + 4], z1 = boxes[k + 5]
        if (axis === 1) {
          if (x < x0 - 8 || x > x1 + 8 || z < z0 - 8 || z > z1 + 8) continue
          const floorGap = Math.abs(y - y1), ceilingGap = Math.abs(ceiling - y0), wide = Math.min(7, area / 1000)
          if (floorGap <= 18) keep(4, piece, floorGap - wide)
          if (ceilingGap <= 24) keep(5, piece, ceilingGap - wide)
          continue
        }
        if (y0 > y + 175 || y1 < y + 65) continue
        const perpendicular = axis === 0 ? (x0 + x1) / 2 - x : (z0 + z1) / 2 - z
        const edge = axis === 0 ? Math.max(z0 - z, z - z1, 0) : Math.max(x0 - x, x - x1, 0)
        if (Math.abs(perpendicular) <= reach && edge <= 32)
          keep(axis + Number(perpendicular > 0), piece, Math.abs(perpendicular) + edge * 2 - Math.min(25, area / 130))
      }
    }
    const result = new Set(best.filter(Boolean).map(one => one.piece))
    memo.set(at, result)
    return result
  }
}
