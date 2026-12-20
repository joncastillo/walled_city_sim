// Mei's building, lot 3A-4A on the resident plan (public/references/study-3.png): about 7 x 7.5 m and 11 storeys.
// The traced lot is squared and set against the game's lane. Every floor above the street is empty for now.
export const lot = { west: -8.5, east: -1.45, north: -4.3, south: 3.2 }
export const wall = .15
export const inner = { west: lot.west + wall, east: lot.east - wall, north: lot.north + wall, south: lot.south - wall }
export const top = 11
export const floorY = (n: number) => n ? 2.88 + (n - 1) * 2.72 : 0

// The switchback stair inside the street door: up the north half, turn, back up the south half.
export const stair = { entry: -2.75, turn: -4.85, west: -5.95, mid: -3.15, south: -2.15, tread: .2625 }
export const stairDoor = { from: -2.65, to: -1.75 }

// Street level: an open stall and the room where the salon was. Neither has a door.
export const rooms = [
  { name: 'Empty stall', west: -3.4, north: -1.9, south: -.2 },
  { name: 'Empty room', west: -5.2, north: .05, south: 2.95 },
]

// The pigeon loft and the foot of the lashed mast: [west, east, north, south].
export const roofBlocks = [[-8.35, -6.15, -4.15, -2.9], [-6.55, -3.85, .65, 1.95]]

export const inLot = (x: number, z: number) => x < -.9 && x > lot.west && z > lot.north && z < lot.south
