import type { Sight } from './sight'
import { bytesOf } from './parts'

// Divides the parts into pieces so that at each spot as little as possible has to be loaded that is not seen there. A
// piece is divided at the spot, or across the axis, that saves the most, until it is small or saves little.
const most = 5e6, small = 5e5, saving = .06

export function divide({ parts, seen, words }: Sight, spots: number): number[][] {
  const bytes = parts.map(bytesOf), groups: number[][] = [parts.map((_, i) => i).filter(i => seen[i].length)], done: number[][] = []
  const weigh = (group: number[]) => group.reduce((sum, i) => sum + bytes[i], 0)
  const sights = (group: number[]) => {
    const all = new Uint32Array(words)
    for (const i of group) for (let w = 0; w < words; w++) all[w] |= seen[i][w]
    let count = 0
    for (let bits of all) for (; bits; bits &= bits - 1) count++
    return { all, count }
  }
  for (let group; (group = groups.pop());) {
    const weight = weigh(group), { all, count } = sights(group)
    if (group.length < 2 || weight <= small) { done.push(group); continue }
    // What a piece costs: its bytes, at every spot that sees any of it.
    const cost = weight * count
    let best: { cost: number, sides: [number[], number[]] } | undefined
    const attempt = (one: (i: number) => boolean) => {
      const sides: [number[], number[]] = [[], []]
      for (const i of group) sides[one(i) ? 0 : 1].push(i)
      if (!sides[0].length || !sides[1].length) return
      const total = sides.reduce((sum, side) => sum + weigh(side) * sights(side).count, 0)
      if (!best || total < best.cost) best = { cost: total, sides }
    }
    const here: number[] = []
    for (let s = 0; s < spots; s++) if (all[s >> 5] >>> (s & 31) & 1) here.push(s)
    for (let k = 0; k < Math.min(24, here.length); k++) {
      const s = here[Math.floor((k + .5) * here.length / Math.min(24, here.length))]
      attempt(i => !!(seen[i][s >> 5] >>> (s & 31) & 1))
    }
    for (const axis of ['x', 'y', 'z'] as const) {
      const sorted = group.map(i => parts[i].middle[axis]).sort((a, b) => a - b), middle = sorted[sorted.length >> 1]
      attempt(i => parts[i].middle[axis] < middle)
    }
    if (best && (weight > most || best.cost < cost * (1 - saving))) groups.push(...best.sides)
    else done.push(group)
  }
  return done
}
