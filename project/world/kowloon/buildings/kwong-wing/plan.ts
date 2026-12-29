import { backEdge, entrance } from './footprint'
import type { Flat } from './apartment/layouts/module'
import { bath } from './apartment/layouts/bath'
import { washer } from './apartment/layouts/washer'
import { sewing } from './apartment/layouts/sewing'
import { mahjong } from './apartment/layouts/mahjong'
import { piecework } from './apartment/layouts/piecework'
// Interior setting-out lines. The outside follows the resident plan's
// tapered 3-1 lot. The wet-room lining and party wall take up the north return.
export const lot = { west: -9, east: -1.7, north: -17.95, south: -6.35 }
// The north corner and the shop wall meet below the first window of 1A.
export const frontReturn = -16.672
export const fascia = { top: 3.4, depth: .2, head: 2.2 }
export const shell = .15
export const rearWall = (z: number) => backEdge(z) + shell
export const top = 12
export const floorY = (n: number) => n ? 2.88 + (n - 1) * 2.72 : 0

// One stair in the south corner. A straight flight climbs from the street door to 1/F, then turns floor by floor.
export const stair = { inner: -8.55, divide: -7.45, landing: -7.4, turn: -5.3, end: -4.2, foot: -3.52, tread: .2625 }
// Top of the 1/F stair screen. The folded hood stands furthest into the turn.
export const landingHood = { floor: (floorY(1) + floorY(2)) / 2, z: lot.south - .55, width: .89, depth: .11 }
// The fourth riser must clear the slab edge to give 2.1 m of headroom.
export const entryGoing = (stair.foot - stair.landing) / 16
export const door = { from: entrance - .475, to: entrance + .475, clearFrom: entrance - .275 }

// The corridor runs along the back; three rooms run from it to their windows on the street.
export const corridor = -7.45
export const toiletEnd = -6.05
export const kitchen = -3.45
const span = (stair.inner - lot.north) / 3
export const bays: [number, number][] = [0, 1, 2].map(i => [lot.north + i * span, lot.north + (i + 1) * span])
export const middle = (bay: number) => (bays[bay][0] + bays[bay][1]) / 2
// Clear the south face of the full-height toilet partition in 1A.
export const firstFloorLampZ = (bay: number) => bay === 0 ? toiletSide(bay) + .135 : middle(bay)
// Heights are measured from the finished floor, above the 20 cm slab.
export function streetWindow(n: number, bay: number) {
  const y = floorY(n)
  if (n === top - 1) return {
    mid: middle(bay) + [.05, -.16, .08][bay], width: [.93, 1.12, .8][bay],
    sill: y + [1.16, 1.01, 1.24][bay], head: y + [2.09, 2.15, 2.01][bay],
  }
  return { mid: middle(bay), width: 1.44, sill: y + .7, head: y + 1.95 }
}
export const doorZ = (bay: number) => bays[bay][1] - .68
export const toiletSide = (bay: number) => bays[bay][0] + 1.65

export type Kind = 'washer' | 'bath' | 'sewing' | 'mahjong' | 'piecework'
// 1/F is as the owner described it. Above it the five kinds of flat take turns, so no two floors running are alike.
const turns: Kind[] = ['bath', 'washer', 'sewing', 'mahjong', 'piecework']
export const floors: Kind[][] = Array.from({ length: top }, (_, n): Kind[] =>
  n === 0 ? [] : [0, 1, 2].map(b => turns[((n - 1) * 3 + b) % turns.length]))
export const flats: Record<Kind, Flat> = { washer, bath, sewing, mahjong, piecework }

// Every furnished bay has an open entrance. The ground and roof have no flats.
export const openFlat = (n: number, bay: number) => floors[n]?.[bay] !== undefined

// Six entrances were built as open frames. Keep them clear, including the shelves beside 1A and 1B.
export const hasEntryLeaf = (n: number, bay: number) =>
  openFlat(n, bay) && n > 1 && (bay !== 1 || (n % 4 !== 1 && n !== top - 1))

export const inWing = (x: number, z: number) => x < -1.05 && x > rearWall(z) - .3 && z < lot.south && z > lot.north - .15
