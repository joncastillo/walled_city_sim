// What the west wall of Mei's home has against it, read from the room's own furniture list, so the wall's dirt
// moves when a bed does. Distances are metres south along the wall from the room's north-west corner.
//
// Nothing here is a recorded fact about a flat in the city. The marks are the ordinary ones such furniture leaves
// on an oil-painted wall, and they stay provisional until a photograph of this wall is matched.
import { meisHome } from './index'
import type { WallWear } from './wall-wear'

// Heights the furniture is built to in world/kowloon/interiors/meis-things.ts and flat-furniture: the top of each
// piece, and the mattress of each bed tier.
const tops: Record<string, number> = { 'mei-bed': .98, 'mei-bunk': 1.76, drawers: .75 }
const tiers: Record<string, number[]> = { 'mei-bed': [.34], 'mei-bunk': [.34, 1.34] }
// The red iron rack over the bed: 1.72 m long, its two brackets let into the wall .04 m in from each end, from
// 1.36 m to 1.66 m up.
const rack = { half: .86, inset: .04, low: 1.36, high: 1.66 }
// The plank shelf at the north end is 1.28 m long at 2.08 m. Its dust line is kept short of both ends.
const plank = { half: .54, under: 2.066 }

type Things = Pick<WallWear, 'against' | 'rubbed' | 'ledges' | 'fixings'>

export function meisWestWall(height: number): Things {
  const things: Required<Things> = { against: [], rubbed: [], ledges: [], fixings: [] }
  for (const [kind, , z, back, , along] of meisHome.items) {
    if (back !== 'w') continue
    const from = z - along / 2, to = z + along / 2
    if (tops[kind]) things.against.push({ from, to, top: tops[kind] })
    // Someone sitting or lying on a mattress rubs the wall from just above it to head height.
    for (const tier of tiers[kind] ?? []) things.rubbed.push({ from: from + .1, to: to - .1, low: tier + .18, high: Math.min(height - .2, tier + .9) })
    if (kind === 'mei-shelf') for (const end of [-1, 1]) for (const up of [rack.low, rack.high])
      things.fixings.push([z + end * (rack.half - rack.inset), up])
    if (kind === 'highshelf') things.ledges.push({ from: z - plank.half, to: z + plank.half, at: plank.under })
  }
  return things
}
