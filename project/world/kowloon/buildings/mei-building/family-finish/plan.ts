// The 5 / F family home in room metres: x east from the west wall, z south from the north wall behind the stair.
import { wholeFloor } from '../rooms/whole-floor'
import { inner, stair, stairDoor, toilets, floorY, toiletDoor } from '../plan'
import type { Area, Scheme } from '../flat-shell'

export const familyFloor = 5
export const west = inner.west, north = stair.south + .12
export const wide = wholeFloor.width, deep = wholeFloor.depth
export const floorAt = floorY(familyFloor)

// The two walled toilets stand out into the room from the south wall.
export const block = { west: toilets[0].west - west, east: toilets[1].east - west, front: toilets[0].north - north }
export const toiletDoors = toilets.map(t => {
  const mid = (t.west + t.east) / 2 - west
  return [mid - toiletDoor / 2, mid + toiletDoor / 2] as [number, number]
})
export const stairOpening: [number, number] = [stairDoor.from - west, stairDoor.to - west]

export const area: Area = { size: [wide, deep], rects: [[0, wide, 0, block.front], [0, block.west, block.front, deep], [block.east, wide, block.front, deep]] }

// Pale green paint over an older cream, with a darker oiled dado where backs and hands rub.
export const scheme: Scheme = { upper: '#b7baa0', dado: '#587263', rail: 1.08, old: '#b3a47f', render: '#77705f', mottle: .55, foot: .6 }

export const windows = (side: 'east' | 'south') => wholeFloor.windows.filter(w => w.side === side)
