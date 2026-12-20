// Kwong Wing building, lot 9-11 on the resident plan (public/references/study-3.png), west of Kwong Ming Street.
// Every floor has this one footprint. Rooms follow the Grand Panorama section beside the street; sizes are inferred.
export const lot = { west: -8.5, east: -1.7, north: -16.7, south: -6.35 }
export const shell = .15
export const top = 12
export const floorY = (n: number) => n ? 2.88 + (n - 1) * 2.72 : 0

// One stair in the south corner, from the street door to the roof.
export const stair = { inner: -8.55, landing: -3, turn: -5.1, west: -6.2, tread: .2625, divide: -7.4 }
export const door = { from: -7.2, to: lot.south }

export const corridor = -3
export const wet = -7.1
export const bays: [number, number][] = [[lot.north, -13.98], [-13.98, -11.27], [-11.27, stair.inner]]
export const middle = (bay: number) => (bays[bay][0] + bays[bay][1]) / 2

export const inWing = (x: number, z: number) => x < -1.05 && x > lot.west - .3 && z < lot.south && z > lot.north - .15

export type Kind = 'spinning' | 'metal' | 'store' | 'hanging' | 'sewing' | 'desks' | 'hair' | 'flat' | 'family' |
  'lounge' | 'office' | 'empty' | 'packing' | 'dorm'
export type Unit = [kind: Kind, from: number, to: number]

// Ground floor first. Each entry is what the drawing shows on that storey, north bay first.
export const floors: Unit[][] = [
  [['spinning', 0, 1], ['metal', 2, 2]],
  [['store', 0, 0], ['hanging', 1, 1], ['sewing', 2, 2]],
  [['desks', 0, 2]],
  [['hair', 0, 1], ['flat', 2, 2]],
  [['flat', 0, 0], ['family', 1, 1], ['store', 2, 2]],
  [['empty', 0, 0], ['packing', 1, 2]],
  [['lounge', 0, 0], ['office', 1, 1], ['flat', 2, 2]],
  [['family', 0, 0], ['dorm', 1, 1], ['flat', 2, 2]],
  [['flat', 0, 0], ['lounge', 1, 1], ['family', 2, 2]],
  [['family', 0, 0], ['flat', 1, 1], ['lounge', 2, 2]],
  [['flat', 0, 0], ['family', 1, 1], ['flat', 2, 2]],
  [['lounge', 0, 0], ['flat', 1, 1], ['family', 2, 2]],
]
export const names: Record<Kind, string> = {
  spinning: 'Spinning workshop', metal: 'Sheet metal shop', store: 'Stores', hanging: 'Yarn workshop', sewing: 'Sewing room',
  desks: 'Room of desks', hair: 'Hairdresser', flat: 'Flat', family: 'Family flat', lounge: 'Sitting room',
  office: 'Small office', empty: 'Empty unit', packing: 'Packing workshop', dorm: 'Sleeping cubicles',
}
