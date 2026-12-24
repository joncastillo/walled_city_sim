// Where each floor's lamps are. The light bake (lighting/scene.ts), the fittings drawn in the game and the lamp
// that follows the viewer all read this list, so a lamp is moved in one place. Moving one needs a floor rebake.
// Mei's own lamps are in lamps.ts.
import { floorY, inner, stair, toilets, top } from './plan'
import { floorPlan, street } from './layout'
import { meiFloor } from './mei-finish'

export type Lamp = {
  // The middle of the glass, and the underside it hangs from.
  at: [number, number, number], ceiling: number,
  // The tube's length along x, or the size of a bulb's source in the bake.
  length: number, kind: 'tube' | 'bulb', place: 'landing' | 'half' | 'room' | 'washroom',
}

// Underside of the half landing above storey n.
const halfUnder = (n: number) => floorY(n) + (floorY(n + 1) - floorY(n)) / 2 - .18

// The order is the order the bake scene adds its sources in. Keep it, or every floor bakes again.
export function floorLamps(level: number): Lamp[] {
  const y = level === top ? floorY(level) + 2.16 : floorY(level + 1) - .34
  const ceiling = level === top ? floorY(level) + 2.3 : floorY(level + 1) - .2
  const list: Lamp[] = [{ at: [(stair.entry + inner.east) / 2, y, stair.mid], ceiling, length: .68, kind: 'tube', place: 'landing' }]
  if (level === top) return list
  list.push({ at: [(stair.turn + stair.west) / 2, y + 1.25, stair.mid], ceiling: level + 2 > top ? y + 1.5 : halfUnder(level + 1), length: .55, kind: 'tube', place: 'half' })
  // A ceiling source for each enclosed bay, and the small washroom bulbs.
  for (const p of level ? floorPlan(level) : street) {
    if (level === meiFloor && p.name === "Mei's home") continue
    if (level === meiFloor + 1 && p.name === "Mei's attic") continue
    list.push({ at: [p.x + p.room.width / 2, y, p.z + p.room.depth * .44], ceiling, length: Math.min(1, p.room.width / 3), kind: 'tube', place: 'room' })
  }
  for (const [i, t] of toilets.entries()) {
    if (i === 0 && (!level || level === meiFloor)) continue
    list.push({ at: [(t.west + t.east) / 2, y, (t.north + t.south) / 2], ceiling, length: .2, kind: 'bulb', place: 'washroom' })
  }
  return list
}

// The lamps that have a fitting drawn: the stair from the street, every lamp of 1/F to 3/F, and the stair and
// landing lamps of the floors above.
const stairOnly = (level: number) => floorLamps(level).filter(l => l.place === 'landing' || l.place === 'half')
export const fittedLamps = () => [...stairOnly(0), ...floorLamps(1), ...floorLamps(2), ...floorLamps(3),
  ...Array.from({ length: top - 3 }, (_, i) => stairOnly(i + 4)).flat()]
