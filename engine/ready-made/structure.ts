import type { Spot } from '../areas'
import type { Listed } from './index'

// The boxes archive also tells us which real chunks hold the large surfaces and worktops around the player.
// Its coordinates are centimetres. Keep an index of the horizontal and vertical slabs without drawing them.
const size = 8, cell = 500, reach = 275
// Keep the adjoining sections of the actual wall along the route back into view.
// A jamb close to the player can belong to a different chunk from the wall beside it.
const wallOffsets = [-300, -200, -130, -65, 0, 65, 130, 200, 300]
const floorSlot = 4 * wallOffsets.length, ceilingSlot = floorSlot + 1, worktopSlot = ceilingSlot + 1
// Keep a nearby work surface in each quadrant within reach of the player.
const worktopReach = 135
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
  let previousSpot: Spot | undefined, previousResult: Set<number> | undefined
  return (at: Spot, entry = false) => {
    const previous = memo.get(at)
    if (!entry && previous) return previous
    if (!entry && previousSpot && previousSpot.x === at.x && previousSpot.y === at.y && previousSpot.z === at.z &&
        previousSpot.ceiling === at.ceiling) return previousResult!
    const x = at.x * 100, y = (at.y ?? 0) * 100, z = at.z * 100, ceiling = (at.ceiling ?? Infinity) * 100
    const best: { piece: number, weight: number }[] = []
    const keep = (side: number, piece: number, weight: number) => {
      if (!best[side] || weight < best[side].weight) best[side] = { piece, weight }
    }
    const search = wallOffsets.at(-1)! + 32
    const lastCol = home(x + search), lastRow = home(z + search)
    for (let col = home(x - search); col <= lastCol; col++) for (let row = home(z - search); row <= lastRow; row++) {
      for (const { index: k, piece, axis, area } of grid.get(col + ',' + row) ?? []) {
        const x0 = boxes[k], y0 = boxes[k + 1], z0 = boxes[k + 2], x1 = boxes[k + 3], y1 = boxes[k + 4], z1 = boxes[k + 5]
        if (axis === 1) {
          const dx = Math.max(x0 - x, x - x1, 0), dz = Math.max(z0 - z, z - z1, 0)
          const height = y1 - y, distance = Math.hypot(dx, dz)
          if (height >= 65 && height <= 110 && area >= 400 && distance <= worktopReach) {
            const side = Number((x0 + x1) / 2 > x) + 2 * Number((z0 + z1) / 2 > z)
            keep(worktopSlot + side, piece, distance - Math.min(20, area / 130))
          }
          if (dx > 8 || dz > 8) continue
          const floorGap = Math.abs(y - y1), ceilingGap = Math.abs(ceiling - y0), wide = Math.min(7, area / 1000)
          if (floorGap <= 18) keep(floorSlot, piece, floorGap - wide)
          if (ceilingGap <= 24) keep(ceilingSlot, piece, ceilingGap - wide)
          continue
        }
        if (y0 > y + 175 || y1 < y + 65) continue
        const perpendicular = axis === 0 ? (x0 + x1) / 2 - x : (z0 + z1) / 2 - z
        if (Math.abs(perpendicular) > reach) continue
        const lateral = axis === 0 ? z : x, low = axis === 0 ? z0 : x0, high = axis === 0 ? z1 : x1
        const side = axis + Number(perpendicular > 0)
        for (const [sample, offset] of wallOffsets.entries()) {
          const edge = Math.max(low - lateral - offset, lateral + offset - high, 0)
          if (edge <= 32) keep(wallOffsets.length * side + sample, piece,
            Math.abs(perpendicular) + edge * 2 - Math.min(25, area / 130))
        }
      }
    }
    // Only the floor, ceiling and closest wall on each side are required at a doorway.
    if (entry) {
      const slots = [floorSlot, ceilingSlot, ...[0, 1, 2, 3].map(side => side * wallOffsets.length + wallOffsets.indexOf(0))]
      return new Set(slots.flatMap(slot => best[slot] ? [best[slot].piece] : []))
    }
    const result = new Set(best.filter(Boolean).map(one => one.piece))
    memo.set(at, result)
    previousSpot = at
    previousResult = result
    return result
  }
}
