import * as T from 'three'
import type { Zone } from '../../../engine/load-zones'
import { lot as wing, floorY as wingY, top as wingTop } from './buildings/kwong-wing/site'
import { inner as mei, floorY as meiY, top as meiTop } from './buildings/mei-building/site'
import { link } from './crossing'

type Lot = { west: number, east: number, north: number, south: number }

// One scene for each storey of the two apartment buildings. The outer walls,
// windows and roofs stay with the street, so the boxes stop inside the walls.
// A storey loads with the storeys its stair joins and the street near its windows.
function storeys(id: string, lot: Lot, floorY: (n: number) => number, top: number): Zone[] {
  return Array.from({ length: top }, (_, n) => ({
    id: id + n,
    box: new T.Box3(new T.Vector3(lot.west, n ? floorY(n) - .2 : -.3, lot.north),
      new T.Vector3(lot.east, floorY(n + 1) - .2, lot.south)),
    near: [n - 1, n + 1].filter(k => k >= 0 && k < top).map(k => id + k),
    reach: 24,
  }))
}

export function loadZones() {
  // Kwong Wing's outer wall is 15 cm thick.
  const gap = .2
  const zones = [
    ...storeys('wing', { west: wing.west + gap, east: wing.east - gap, north: wing.north + gap, south: wing.south - gap }, wingY, wingTop),
    ...storeys('mei', mei, meiY, meiTop),
  ]
  // The 9/F crossing looks into both buildings.
  const a = 'wing' + link.floor, b = 'mei' + link.floor
  zones.find(z => z.id === a)?.near?.push(b)
  zones.find(z => z.id === b)?.near?.push(a)
  zones.push({
    id: 'crossing', near: [a, b], reach: 24,
    box: new T.Box3(new T.Vector3(link.from, link.y - .2, link.north), new T.Vector3(link.to, link.y + 2.5, link.south)),
  })
  // From the street only the ground floors show through their open fronts.
  return { zones, outside: ['wing0', 'mei0'] }
}
