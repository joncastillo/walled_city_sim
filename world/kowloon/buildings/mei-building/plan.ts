// Mei's building, lot 3A-4A on the resident plan (public/references/study-3.png): about 7 x 7.5 m and 11 storeys.
// The traced lot is squared and set against the game's lane. Every floor above the street is empty for now.
export const lot = { west: -8.5, east: -1.45, north: -4.3, south: 3.2 }
export const wall = .15
export const inner = { west: lot.west + wall, east: lot.east - wall, north: lot.north + wall, south: lot.south - wall }
export const top = 11
export const floorY = (n: number) => n ? 2.88 + (n - 1) * 2.72 : 0

// The switchback stair inside the street door: up the north half, turn, back up the south half.
export const stair = { entry: -2.75, turn: -4.85, west: -5.95, mid: -3.15, south: -2.15, tread: .2625 }
// The first flight up from the street starts nearer the street than the others, so its mosaic meets the street
// face of the lot and its half landing is longer.
export const firstEntry = lot.east - .71
export const stairDoor = { from: -2.65, to: -1.75 }

// What Mei walks round on the roof, as [west, east, north, south]: the pigeon loft, the foot of the lashed mast,
// the pot bench by the stair head, the seat and drying tray by the east parapet, the two south corners and the
// potted garden along the west parapet (roof-garden.ts) and the feet of the props under the washing.
export const roofBlocks = [[-8.35, -6.15, -4.15, -2.9], [-6.9, -3.85, .65, 1.95], [-5.95, -3.7, -2.03, -1.66],
  [-1.98, -1.6, .25, 1.85], [-8.35, -8.02, 2.35, 3.05], [-7.65, -7.15, 2.83, 3.05], [-1.98, -1.6, 2.3, 3.05],
  [-8.35, -8.02, -2.82, 2.06], [-8.35, -7.15, -2.82, -1.24],
  [-3.4, -2.4, 2.83, 3.05]]

// The toilets are part of the building: two places on every floor above the street, and the eastern one for the shop
// below, back against the lane wall on either side of one drain stack. Upstairs each is walled, with its door to the
// north, a sink and a shower; the shop walls its own. 'vent' is the small window, along x.
export const toilets = [
  { west: -6.25, east: -5.05, north: 1.8, south: inner.south, vent: { from: -5.95, to: -5.6 } },
  { west: -4.95, east: -3.75, north: 1.8, south: inner.south, vent: { from: -4.4, to: -4.05 } },
]
export const toiletDoor = .72
// A toilet's own walls as [west, east, north, south]: two sides, and the two pieces beside its door.
export const toiletWalls = ({ west, east, north, south }: typeof toilets[number]) => {
  const mid = (west + east) / 2
  return [[west, west + .05, north, south], [east - .05, east, north, south],
    [west + .05, mid - toiletDoor / 2, north, north + .05], [mid + toiletDoor / 2, east - .05, north, north + .05]]
}
export const stack = { x: -5, z: lot.south + .07 }

export const inLot = (x: number, z: number) => x < -.9 && x > lot.west && z > lot.north && z < lot.south
